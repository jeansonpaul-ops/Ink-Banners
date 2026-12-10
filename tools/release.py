#!/usr/bin/env python3
"""Prépare une mise en ligne d'Ink & Banners.

  python3 tools/release.py            régénère la liste du cache hors ligne (sw.js),
                                      incrémente CACHE et le numéro de version affiché (BUILD)
  python3 tools/release.py --check    vérifie seulement que sw.js liste bien tous les fichiers
  python3 tools/release.py --test     idem que sans option, puis lance tests/smoke.py

Règles du cache :
  - tout ce qui est dans js/, assets/ et icons/ est mis en cache, sauf les fichiers carthage-*
    (faction retirée), pictos/manifest.json et les pictos de commande que index.html n'utilise pas ;
  - les figurines (dossiers de LAZY, sauf leurs .json) ne sont pas préchargées à l'installation :
    le service worker les garde au premier usage dans un cache à part (LAZYC), qui ne change que si
    ces fichiers changent ; « Préparer toutes les armées » (Règles) les télécharge d'un coup.
"""
import datetime, hashlib, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LAZY = ("assets/figs3/", "assets/figs/")


def asset_files():
    return asset_files_in(ROOT)


def asset_files_in(root):
    html = "".join(open(os.path.join(dp, f), encoding="utf-8").read() for dp, _, fs in os.walk(os.path.join(root, "js")) for f in fs) + open(os.path.join(root, "index.html"), encoding="utf-8").read()
    out = []
    for top in ("js", "assets", "icons"):
        for dp, dn, fn in os.walk(os.path.join(root, top)):
            dn.sort()
            for f in sorted(fn):
                rel = os.path.relpath(os.path.join(dp, f), root).replace(os.sep, "/")
                if "carthage" in f or rel == "assets/pictos/manifest.json" or f.startswith("."):
                    continue
                if rel.startswith("assets/pictos/i/") and f[:-5] not in html:
                    continue
                out.append(rel)
    return out


def split(files):
    isl = lambda f: f.startswith(LAZY) and not f.endswith(".json")
    core = ["./", "manifest.webmanifest"] + [f for f in files if not isl(f)]
    lazy = [f for f in files if isl(f)]
    return core, lazy


def write_sw(core, lazy, bump):
    p = os.path.join(ROOT, "sw.js")
    s = open(p, encoding="utf-8").read()
    n = int(re.search(r"const CACHE='ink-v(\d+)';", s).group(1)) + (1 if bump else 0)
    s = re.sub(r"const CACHE='ink-v\d+';", "const CACHE='ink-v%d';" % n, s)
    body = ",\n".join('  "%s"' % f for f in core)
    s = re.sub(r"const FILES=\[.*?\n\];", lambda m: "const FILES=[\n" + body + "\n];", s, flags=re.S)
    lz = ",\n".join('  "%s"' % f for f in lazy)
    s = re.sub(r"const LAZY=\[.*?\n\];", lambda m: "const LAZY=[\n" + lz + "\n];", s, flags=re.S)
    h = hashlib.sha1()
    for f in lazy:
        h.update(f.encode())
        h.update(open(os.path.join(ROOT, f), "rb").read())
    s = re.sub(r"const LAZYC='[^']*';", "const LAZYC='ink-armees-%s';" % h.hexdigest()[:8], s)
    open(p, "w", encoding="utf-8").write(s)
    return n


def write_build(n):
    p = os.path.join(ROOT, "js", "base.js")
    s = open(p, encoding="utf-8").read()
    tag = "v%d · %s" % (n, datetime.date.today().strftime("%d/%m/%Y"))
    s2 = re.sub(r"const BUILD='[^']*';", "const BUILD='%s';" % tag, s)
    if s2 == s and "const BUILD=" not in s:
        sys.exit("js/base.js : constante BUILD introuvable")
    open(p, "w", encoding="utf-8").write(s2)
    return tag


def check():
    s = open(os.path.join(ROOT, "sw.js"), encoding="utf-8").read()
    listed = set(re.findall(r'"([^"]+)"', s))
    core, lazy = split(asset_files())
    missing = [f for f in core + lazy if f not in listed]
    gone = [f for f in listed if f not in ("./",) and "/" in f and not os.path.exists(os.path.join(ROOT, f))]
    for f in missing:
        print("absent de sw.js :", f)
    for f in gone:
        print("listé mais introuvable :", f)
    return not missing and not gone


def main():
    if "--check" in sys.argv:
        ok = check()
        print("sw.js à jour" if ok else "sw.js à régénérer : python3 tools/release.py")
        sys.exit(0 if ok else 1)
    core, lazy = split(asset_files())
    n = write_sw(core, lazy, bump=True)
    tag = write_build(n)
    print("cache ink-v%d · %d fichiers au départ, %d à la demande · version affichée « %s »" % (n, len(core), len(lazy), tag))
    if "--test" in sys.argv:
        sys.exit(subprocess.call([sys.executable, os.path.join(ROOT, "tests", "smoke.py")]))


if __name__ == "__main__":
    main()
