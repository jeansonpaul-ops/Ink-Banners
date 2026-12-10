#!/usr/bin/env python3
"""Publie la version bêta d'Ink & Banners dans le dossier beta/ de la branche main.

Organisation :
  - branche main, à la racine : la version normale (stable), celle des joueurs ;
  - branche main, dossier beta/ : la version d'essai des premiers joueurs
    (https://jeansonpaul-ops.github.io/Ink-Banners/beta/) ;
  - branche dev : là où l'on développe.

  python3 tools/beta.py            depuis dev (arbre propre) : construit beta/ sur main dans un arbre de travail
                                   à part, lance le test de fumée sur la bêta, puis fait le commit sur main
  python3 tools/beta.py --push     idem, puis envoie main sur GitHub
  python3 tools/beta.py --dry      construit dans un dossier temporaire et s'arrête (pour vérifier)

La bêta partage les images de la racine (assets/, icons/) grâce à <base href="../"> : seuls index.html, js/,
le manifeste et le service worker sont copiés dans beta/. Les nouvelles images de dev sont ajoutées à la racine
de main (sans effet sur la version normale, qui ne les charge pas) ; une image MODIFIÉE dans dev reste dans son
ancienne version pour la bêta jusqu'au passage en version normale : le script la signale.

Passer la bêta en version normale : git checkout main && git merge dev && python3 tools/release.py --test && git push
"""
import datetime, os, re, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
import release  # noqa: E402


def git(*a, cwd=ROOT, out=False):
    r = subprocess.run(["git", *a], cwd=cwd, capture_output=True, text=True)
    if r.returncode:
        sys.exit("git %s : %s" % (" ".join(a), r.stderr.strip() or r.stdout.strip()))
    return r.stdout.strip() if out else None


def build(dst, src=ROOT):
    """Écrit la bêta dans dst/beta/ (dst = racine d'un arbre de main) à partir de l'arbre src."""
    b = os.path.join(dst, "beta")
    if os.path.isdir(b):
        shutil.rmtree(b)
    os.makedirs(b)
    shutil.copytree(os.path.join(src, "js"), os.path.join(b, "js"))
    sha = git("rev-parse", "--short", "HEAD", cwd=src, out=True)
    tag = "bêta %s · %s" % (sha, datetime.date.today().strftime("%d/%m/%Y"))
    p = os.path.join(b, "js", "base.js")
    s = open(p, encoding="utf-8").read()
    open(p, "w", encoding="utf-8").write(re.sub(r"const BUILD='[^']*';", "const BUILD='%s';" % tag, s))
    # page : toutes les adresses relatives partent de la racine du site, sauf le code et le manifeste de la bêta
    h = open(os.path.join(src, "index.html"), encoding="utf-8").read()
    h = h.replace("<head>", '<head>\n<base href="../">', 1)
    h = h.replace('src="js/', 'src="beta/js/')
    h = h.replace('href="manifest.webmanifest"', 'href="beta/manifest.webmanifest"')
    h = re.sub(r"<title>([^<]*)</title>", lambda m: "<title>%s (bêta)</title>" % m.group(1), h, count=1)
    open(os.path.join(b, "index.html"), "w", encoding="utf-8").write(h)
    m = open(os.path.join(src, "manifest.webmanifest"), encoding="utf-8").read()
    m = m.replace('"name": "Ink & Banners"', '"name": "Ink & Banners (bêta)"').replace('"short_name": "Ink & Banners"', '"short_name": "I&B bêta"')
    m = m.replace('"src": "icons/', '"src": "../icons/')
    open(os.path.join(b, "manifest.webmanifest"), "w", encoding="utf-8").write(m)
    # images nouvelles ou modifiées dans dev
    changed = []
    for top in ("assets", "icons"):
        for dp, _, fs in os.walk(os.path.join(src, top)):
            for f in fs:
                a = os.path.join(dp, f)
                rel = os.path.relpath(a, src)
                t = os.path.join(dst, rel)
                if not os.path.exists(t):
                    os.makedirs(os.path.dirname(t), exist_ok=True)
                    shutil.copy2(a, t)
                elif open(a, "rb").read() != open(t, "rb").read():
                    changed.append(rel.replace(os.sep, "/"))
    # service worker de la bêta : mêmes règles que la version normale, chemins vus depuis beta/
    files = [f for f in release.asset_files_in(src)]
    core, lazy = release.split(files)
    core = ["./", "manifest.webmanifest"] + [f if f.startswith("js/") else "../" + f for f in core if f not in ("./", "manifest.webmanifest")]
    lazy = ["../" + f for f in lazy]
    sw = open(os.path.join(src, "sw.js"), encoding="utf-8").read()
    n = int(re.search(r"const CACHE='ink-v(\d+)';", sw).group(1))
    sw = re.sub(r"const CACHE='ink-v\d+';", "const CACHE='beta-ink-v%d%s';" % (n, sha), sw)
    sw = re.sub(r"const LAZYC='ink-armees-([^']*)';", r"const LAZYC='beta-ink-armees-\1';", sw)
    sw = re.sub(r"const FILES=\[.*?\n\];", lambda _: "const FILES=[\n" + ",\n".join('  "%s"' % f for f in core) + "\n];", sw, flags=re.S)
    sw = re.sub(r"const LAZY=\[.*?\n\];", lambda _: "const LAZY=[\n" + ",\n".join('  "%s"' % f for f in lazy) + "\n];", sw, flags=re.S)
    open(os.path.join(b, "sw.js"), "w", encoding="utf-8").write(sw)
    return tag, changed


def main():
    if "--dry" in sys.argv:
        d = tempfile.mkdtemp(prefix="ib-beta-")
        tag, ch = build(d)
        print("bêta construite dans", d, "·", tag)
        for c in ch:
            print("image modifiée dans dev, ancienne version dans la bêta :", c)
        return
    br = git("rev-parse", "--abbrev-ref", "HEAD", out=True)
    if br == "main":
        sys.exit("À lancer depuis la branche dev (la racine de main est la version normale).")
    if git("status", "--porcelain", out=True):
        sys.exit("Arbre de travail pas propre : fais d'abord un commit.")
    sha = git("rev-parse", "--short", "HEAD", out=True)
    subj = git("log", "-1", "--format=%s", out=True)
    wt = tempfile.mkdtemp(prefix="ib-main-")
    os.rmdir(wt)
    git("worktree", "add", wt, "main")
    try:
        tag, ch = build(wt)
        for c in ch:
            print("image modifiée dans dev, ancienne version dans la bêta :", c)
        env = dict(os.environ, IB_PATH="beta/")
        if subprocess.call([sys.executable, os.path.join(ROOT, "tests", "smoke.py"), "--root", wt], env=env):
            sys.exit("Le test de fumée échoue sur la bêta : rien n'est publié.")
        git("add", "-A", "beta", "assets", "icons", cwd=wt)
        git("commit", "-q", "-m", "Bêta %s : %s" % (sha, subj), cwd=wt)
        if "--push" in sys.argv:
            git("push", "-q", "origin", "main", cwd=wt)
        print("bêta publiée (%s)%s" % (tag, " et envoyée" if "--push" in sys.argv else " ; envoie main pour la mettre en ligne"))
    finally:
        git("worktree", "remove", "--force", wt)


if __name__ == "__main__":
    main()
