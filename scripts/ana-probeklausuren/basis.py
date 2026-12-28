# Erzeugt src/lib/ana/klausurN.ts und rechnet dabei jede Rechenaufgabe mit sympy nach.
# Aufruf: pip install sympy, dann in diesem Ordner "python3 k1.py" bis "python3 k8.py" (Nr. 6 ist die echte Klausur und hat kein Skript).
import json, os
from sympy import *
x, y, z, t, s, a, lam = symbols("x y z t s a lambda", real=True)
FRAGEN = []
G = {"L": "Aussagenlogik", "M": "Mengen und Funktionen", "G": "Grenzwerte und Stetigkeit", "H": "Handwerkszeug",
     "O": "Optimierung ohne Nebenbedingungen", "N": "Optimierung mit Nebenbedingungen"}
def Q(t, f, richtig, falsch, e, *checks):
    g, d = t.split(":", 1)
    assert len(falsch) == 3, f
    assert len({richtig, *falsch}) == 4, f
    for i, c in enumerate(checks):
        assert c == True or c is S.true, (f, i, c)
    for txt in [f, richtig, e, *falsch]:
        assert txt.count("$") % 2 == 0, txt
    FRAGEN.append([G[g] + " · " + d.strip(), f, richtig, falsch, e])
def eq(u, v): return simplify(u - v) == 0
def schreiben(nr):
    assert len(FRAGEN) == 25, len(FRAGEN)
    kopf = 'import type { AnaRoh } from "../anaProbeklausuren.ts";\n\n// Erzeugt und mit sympy nachgerechnet (scripts/ana-probeklausuren). Thema, Frage, richtige Antwort, 3 falsche, Erklärung.\n'
    zeilen = ",\n".join("  " + json.dumps(q, ensure_ascii=False) for q in FRAGEN)
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f"../../src/lib/ana/klausur{nr}.ts"), "w", encoding="utf-8").write(f"{kopf}export const ANA{nr}: AnaRoh[] = [\n{zeilen},\n];\n")
    print("ok", nr, len(FRAGEN))
