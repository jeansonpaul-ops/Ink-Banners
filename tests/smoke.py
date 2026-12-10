#!/usr/bin/env python3
"""Test de fumée d'Ink & Banners : le jeu se lance, les menus s'ouvrent, chaque faction se bat.

  python3 tests/smoke.py                 sert le dépôt sur un port libre et teste en paysage
  python3 tests/smoke.py --portrait      teste aussi en portrait
  CHROME=/chemin/vers/chrome python3 tests/smoke.py

Nécessite : pip install playwright && python3 -m playwright install chromium
Code de sortie 0 si tout passe, 1 sinon. Aucune erreur JavaScript n'est tolérée.
"""
import asyncio, functools, http.server, json, os, socketserver, sys, threading

from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# --root <dossier> : tester un autre arbre (tools/beta.py) ; IB_PATH=beta/ : tester la page de la bêta
if "--root" in sys.argv:
    ROOT = sys.argv[sys.argv.index("--root") + 1]
PAGE = os.environ.get("IB_PATH", "")
FACS = ["japon", "mongols", "rome", "gaulois", "chevaliers", "vikings"]
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = functools.partial(Quiet, directory=ROOT)
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/%sindex.html" % (srv.server_address[1], PAGE)


class Run:
    def __init__(self):
        self.fails = []

    def check(self, ok, what):
        print(("  ok   " if ok else "  ÉCHEC ") + what)
        if not ok:
            self.fails.append(what)


async def page_test(b, url, vw, vh, r):
    pg = await b.new_page(viewport={"width": vw, "height": vh}, has_touch=True)
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "favicon" not in m.text else None)
    await pg.goto(url)
    await pg.wait_for_timeout(1500)
    await pg.click(".in-skip")
    await pg.wait_for_timeout(400)
    r.check(await pg.evaluate("document.querySelectorAll('[data-a]').length>3"), "menu principal (%dx%d)" % (vw, vh))
    for a, sel in (("camp", ".cchoose"), ("main", "[data-a=quick]"), ("quick", "[data-k=fac0]"), ("main", "[data-a=help]"), ("help", "[data-a=exp]")):
        await pg.evaluate("document.querySelector('[data-a=%s]').click()" % a)
        await pg.wait_for_timeout(350)
        r.check(await pg.evaluate("!!document.querySelector('%s')" % sel), "écran « %s »" % a)
    # chaque campagne s'ouvre et affiche sa carte
    await pg.evaluate("document.querySelector('[data-a=main]').click()")
    await pg.evaluate("document.querySelector('[data-a=camp]').click()")
    await pg.wait_for_timeout(300)
    camps = await pg.evaluate("[...document.querySelectorAll('[data-a=campgo]')].map(b=>[b.dataset.cid,b.dataset.sid])")
    for cid, sid in camps:
        await pg.evaluate("document.querySelector('[data-a=campgo][data-cid=\"%s\"][data-sid=\"%s\"]').click()" % (cid, sid))
        await pg.wait_for_timeout(450)
        r.check(await pg.evaluate("!!document.querySelector('.camp svg [data-prov]')"), "campagne %s / %s" % (cid, sid))
        await pg.evaluate("document.querySelector('[data-a=campsel]').click()")
        await pg.wait_for_timeout(250)
    # bataille guidée : la carte d'entrée existe, la première consigne s'affiche, le pronostic se calcule
    await pg.evaluate("mainMenu();document.querySelector('[data-a=quick]').click()")
    await pg.wait_for_timeout(300)
    r.check(await pg.evaluate("!!document.querySelector('.tuto-c')"), "carte « bataille guidée »")
    await pg.evaluate("document.querySelector('.tuto-c').click()")
    await pg.wait_for_timeout(800)
    r.check("Étape 1" in await pg.evaluate("document.querySelector('#note').innerText"), "bataille guidée : étape 1")
    r.check(await pg.evaluate("(()=>{const a=U.find(u=>u.side===0&&u.t==='yari'),e=U.find(u=>u.side===1&&u.t==='kiba');return odds(a,e,a).r>1})()"),
            "pronostic : piquiers contre cavaliers favorables")
    # une bataille par faction
    for i, f in enumerate(FACS):
        foe = FACS[(i + 3) % len(FACS)]
        await pg.evaluate("window.EBnoAuto=1;setQ('hi');closeOv();startGame({fac:%s,mode:'ai',map:%s,seed:%d})" % (json.dumps([f, foe]), json.dumps("classic" if i % 2 else "random"), 7 + i))
        for _ in range(30):
            await pg.wait_for_timeout(300)
            rd = await pg.evaluate("JSON.stringify(EBf3().ready)")
            if f + "-kiba|0" in rd and foe + "-kiba|1" in rd:
                break
        r.check(f + "-yari|0" in rd, "figurines %s chargées" % f)
        await pg.evaluate("[...document.querySelectorAll('button')].find(b=>/Commencer/.test(b.textContent)).click()")
        await pg.evaluate("EBsim(60,true)")
        st = json.loads(await pg.evaluate("JSON.stringify(EBstate())"))
        r.check(len(st["units"]) > 10 and st["btime"] >= 55, "bataille %s contre %s (60 s simulées)" % (f, foe))
        # une bataille peut s'enliser : jusqu'à 20 minutes simulées, puis la chronique a quelques secondes pour monter
        for _ in range(2):
            await pg.evaluate("EBsim(600,true)")
            if await pg.evaluate("ended"):
                break
        try:
            await pg.wait_for_function("!!document.querySelector('.scroll.fin .led')", timeout=10000)
            fin = True
        except Exception:
            fin = False
        r.check(fin, "chronique de fin %s contre %s%s" % (f, foe, "" if await pg.evaluate("ended") else " (bataille non terminée)"))
    r.check(not errs, "aucune erreur JavaScript" + ("" if not errs else " : " + errs[0][:200]))
    await pg.close()


async def main():
    srv, url = serve()
    r = Run()
    async with async_playwright() as p:
        exe = os.environ.get("CHROME") or ("/usr/bin/google-chrome" if os.path.exists("/usr/bin/google-chrome") else None)
        b = await p.chromium.launch(executable_path=exe, args=ARGS)
        await page_test(b, url, 1180, 820, r)
        if "--portrait" in sys.argv:
            await page_test(b, url, 820, 1180, r)
        await b.close()
    srv.shutdown()
    print("\n%d échec(s)" % len(r.fails) if r.fails else "\nTout passe.")
    return 1 if r.fails else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
