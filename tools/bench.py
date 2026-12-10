#!/usr/bin/env python3
"""Banc d'équilibrage d'Ink & Banners : l'IA affronte l'IA, faction contre faction.

  python3 tools/bench.py                    20 combats par paire, IA Capitaine des deux côtés
  python3 tools/bench.py -n 40              40 combats par paire
  python3 tools/bench.py --ai 2 1           Maréchal (côté 0) contre Capitaine (côté 1) : mesure l'écart entre niveaux
  python3 tools/bench.py --mirror           seulement les batailles miroir (doivent être proches de 50 %)

Chaque paire joue la moitié des combats de chaque côté de la carte, sur le gué classique et des cartes aléatoires,
avec des armées recrutées au hasard pour 4 000 koku (règle du mode Bataille). Une bataille qui atteint 10 minutes
est jugée aux hommes restants.
Écrit le tableau dans tests/equilibrage.md et l'affiche. Cible : chaque faction entre 45 et 55 % au total.
Avec 20 combats par paire, l'incertitude sur une case est d'environ ±11 points : ne corriger que les écarts nets.
"""
import argparse, asyncio, datetime, json, os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "tests"))
from smoke import serve, ARGS  # noqa: E402
from playwright.async_api import async_playwright  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FACS = ["japon", "mongols", "rome", "gaulois", "chevaliers", "vikings"]

FIGHT = """([f0,f1,seed,ail])=>{
  const exp=a=>['taisho',...RTYPES.flatMap(t=>Array(a[t]||0).fill(t))];
  closeOv();startGame({fac:[f0,f1],mode:'ai',map:seed%2?'classic':'random',kind:'plaine',seed,ail,
    armies:[mkU(exp(autoArmy(4000,f0))),mkU(exp(autoArmy(4000,f1)))]});
  EBsim(600,true);
  const men=s=>U.filter(u=>u.side===s&&!u.dead&&!u.fled).reduce((n,u)=>n+u.hp,0);
  const a=active(0).length,b=active(1).length;
  return {w:a&&!b?0:b&&!a?1:(men(0)>=men(1)?0:1),t:Math.round(btime),end:ended}}"""


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("-n", type=int, default=20)
    ap.add_argument("--ai", type=int, nargs=2, default=[1, 1])
    ap.add_argument("--mirror", action="store_true")
    ap.add_argument("--only", help="ne jouer que les paires où figure cette faction")
    a = ap.parse_args()
    srv, url = serve()
    wins = {f: {g: [0, 0] for g in FACS} for f in FACS}  # wins[f][g] = [victoires de f, combats]
    times, timeouts, side0 = [], 0, 0
    async with async_playwright() as p:
        exe = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
        b = await p.chromium.launch(executable_path=exe, args=ARGS)
        pg = await b.new_page(viewport={"width": 800, "height": 600})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(url)
        await pg.wait_for_timeout(1200)
        await pg.evaluate("window.EBnoAuto=1;setQ('lo');document.querySelector('.in-skip')&&document.querySelector('.in-skip').click()")
        pairs = [(f, f) for f in FACS] if a.mirror else [(f, g) for i, f in enumerate(FACS) for g in FACS[i:]]
        if a.only:
            pairs = [(f, g) for f, g in pairs if a.only in (f, g) and f != g]
        for f, g in pairs:
            for k in range(a.n):
                # moitié des combats de chaque côté ; le niveau d'IA suit le côté, pas la faction
                f0, f1 = (f, g) if k % 2 == 0 else (g, f)
                r = await pg.evaluate(FIGHT, [f0, f1, 1000 + k * 7 + len(f) * 31 + len(g), a.ai])
                times.append(r["t"])
                side0 += 1 if r["w"] == 0 else 0
                timeouts += 0 if r["end"] else 1
                wf = f0 if r["w"] == 0 else f1
                if f == g:
                    wins[f][f][0] += 1 if r["w"] == 0 else 0
                    wins[f][f][1] += 1
                else:
                    wins[f][g][1] += 1
                    wins[g][f][1] += 1
                    wins[wf][g if wf == f else f][0] += 1
            print("  %-10s contre %-10s %s" % (f, g, "%d/%d" % tuple(wins[f][g])), flush=True)
        await b.close()
    srv.shutdown()

    def pct(v):
        return "—" if not v[1] else "%d %%" % round(100 * v[0] / v[1])
    lines = ["# Banc d'équilibrage", "",
             "%s · %d combats par paire · IA %s (côté 0) contre %s (côté 1) · armées de 4 000 koku tirées au hasard." % (
                 datetime.date.today().isoformat(), a.n, ["Recrue", "Capitaine", "Maréchal"][a.ai[0]], ["Recrue", "Capitaine", "Maréchal"][a.ai[1]]),
             "", "Lecture : pourcentage de victoires de la faction en ligne contre la faction en colonne. "
             "Pour les batailles miroir, victoires du côté 0 (gauche).", ""]
    lines.append("| | " + " | ".join(FACS) + " | Total |")
    lines.append("|---" * (len(FACS) + 2) + "|")
    for f in FACS:
        tot = [sum(wins[f][g][0] for g in FACS if g != f), sum(wins[f][g][1] for g in FACS if g != f)]
        lines.append("| **%s** | " % f + " | ".join(pct(wins[f][g]) for g in FACS) + " | **%s** |" % pct(tot))
    ts = sorted(times)
    lines += ["", "Durée médiane d'une bataille : %d s (simulées). Batailles arrivées à 10 minutes : %d sur %d." % (
        ts[len(ts) // 2] if ts else 0, timeouts, len(ts)),
        "Victoires du côté 0 (gauche) : %d %% de %d combats." % (round(100 * side0 / max(1, len(ts))), len(ts))]
    if errs:
        lines += ["", "Erreurs JavaScript : " + errs[0][:300]]
    out = "\n".join(lines) + "\n"
    if not a.mirror and not a.only and a.ai == [1, 1]:
        open(os.path.join(ROOT, "tests", "equilibrage.md"), "w", encoding="utf-8").write(out)
    print("\n" + out)
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
