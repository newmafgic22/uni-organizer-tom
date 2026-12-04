#!/usr/bin/env python3
"""Erzeugt src/lib/expeditionKarte.ts aus dem Design-Entwurf (design/expedition/winterfeldzug-mannheim.html + shared.js).
Aufruf: python3 scripts/expedition-karte.py <ordner mit w.html und shared.js>"""
import re, sys, pathlib
ordner = pathlib.Path(sys.argv[1])
html = (ordner / "w.html").read_text()
shared = (ordner / "shared.js").read_text()
js = html[html.rindex("<script>") + 8 : html.index('document.getElementById("seite")')]

def ers(alt, neu, n=1):
    global js
    assert js.count(alt) >= 1, alt
    js = js.replace(alt, neu, n)

ers('const D = DATEN; document.getElementById("defs").innerHTML = ICONS;', "")
js = re.sub(r"DATEN\.etappen\.forEach\(.*\n", "", js)
ers("akt = D.etappen.findIndex(e => D.schritte < e.bei);", "aktRoh = D.etappen.findIndex(e => D.schritte < e.bei), akt = aktRoh < 0 ? D.etappen.length : aktRoh;")
ers("const rIdxAkt = ", "const rIdxAkt = aktRoh < 0 ? ROUTE.length - 1 : ")
js, n = re.subn(r"const steil = \(.*\);", "const steil = false;", js); assert n == 1
js, n = re.subn(r"\n\s*<circle cx=\"\$\{fx\}\"[^\n]*\n\s*\$\{figur\([^\n]*\n", "\n", js); assert n == 1, n
js, n = re.subn(r"\nconst ia = [^\n]*\nconst fx = [^\n]*", "", js); assert n == 1
ers('document.getElementById("karte").insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 ${MW} ${MH}" width="${MW}" height="${MH}"><defs>', 'const svg = (`<svg viewBox="0 0 ${MW} ${MH}" class="exp-karte" role="img" aria-label="Karte der Team-Expedition"><defs>${ICONS}')
ers('return `<g fill="#fff">${f}</g>`', 'return `<g fill="#fff" class="exp-schnee">${f}</g>`')
icons = shared[shared.index("const ICONS") : shared.index("// Zufall")]
rng = re.search(r"function rng.*", shared).group(0)
out = f"""/* eslint-disable */
// @ts-nocheck
// ERZEUGT von scripts/expedition-karte.py aus dem Design-Entwurf „Winterfeldzug Mannheim“. Nicht von Hand ändern.
// Zeichnet die Sechseck-Karte als SVG-Text (nur eigene Formen, keine Emojis) und liefert die Punkte für Figuren und Klickflächen.
export {icons.strip()}
{rng}

export function expeditionKarte(D) {{
{js.rstrip()}
  const oben = (p) => {{ const t = tiles.find((x) => x.k === key(...p)); return [t.x, t.y - t.h]; }};
  return {{
    svg,
    breite: MW,
    hoehe: MH,
    weg: ROUTE.map(oben),
    etappen: ETAPPE_IDX.map((i) => oben(ROUTE[i])),
    bosse: Object.entries(BOSS).sort((a, b) => a[1] - b[1]).map(([k]) => oben(k.split(",").map(Number))),
    position: rIdxAkt,
  }};
}}
"""
pathlib.Path(__file__).resolve().parent.parent.joinpath("src/lib/expeditionKarte.ts").write_text(out)
print("ok", len(out))
