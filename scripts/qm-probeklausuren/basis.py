# Erzeugt src/lib/qm/klausuren.ts (5 Probeklausuren Quantitative Methoden) und rechnet dabei alles nach:
# Matrizen mit sympy, lineare Programme über alle Ecken, Simplex-Schritte mit Brüchen.
# Aufruf: pip install sympy, dann in diesem Ordner "python3 erzeugen.py".
import json, os, random, itertools
from fractions import Fraction as Fr
from sympy import Matrix, symbols, solve, Rational

T = {1: "Aufgabe 1 · Grundlegende Matrixrechnung", 2: "Aufgabe 2 · Fortgeschrittene Lineare Algebra", 3: "Aufgabe 3 · Lineare Optimierung I (grafisch)",
     4: "Aufgabe 4 · Lineare Optimierung II (Simplex)", 5: "Aufgabe 5 · Anwendung der Optimierung"}
ROEM = ["I", "II", "III", "IV"]

def num(v):
    """Zahl als LaTeX mit deutschem Komma (Brüche nur, wenn keine endliche Dezimalzahl)"""
    v = Fr(v)
    if v.denominator == 1: return str(v.numerator)
    d = v.denominator
    while d % 2 == 0: d //= 2
    while d % 5 == 0: d //= 5
    if d == 1:
        s = f"{float(v):.4f}".rstrip("0")
        return s.replace(".", "{,}")
    return ("-" if v < 0 else "") + rf"\frac{{{abs(v.numerator)}}}{{{v.denominator}}}"
def pm(M):
    return r"\begin{pmatrix}" + r"\\".join("&".join(e if isinstance(e, str) else num(Fr(str(e))) for e in z) for z in M) + r"\end{pmatrix}"
def lin(koeff, namen=("x_1", "x_2", "x_3")):
    """3x_1+2x_2 als LaTeX"""
    out = ""
    for k, n in zip(koeff, namen):
        k = Fr(k)
        if k == 0: continue
        vz = "-" if k < 0 else ("+" if out else "")
        out += vz + ("" if abs(k) == 1 else num(abs(k))) + n
    return out or "0"

class Klausur:
    def __init__(self, nr):
        self.nr, self.a, self.rnd = nr, [], random.Random(1000 + nr)
    def _add(self, auf, d):
        for txt in (d["f"], d["e"], *d.get("o", [])): assert txt.count("$") % 2 == 0, txt
        d["t"] = T[auf]; self.a.append(d)
    def zahl(self, auf, p, f, z, e):
        z = Fr(z); assert (z * 100).denominator == 1, (f, z)  # ohne Taschenrechner: höchstens 2 Nachkommastellen
        self._add(auf, {"f": f, "p": p, "z": float(z) if z.denominator != 1 else int(z), "e": e})
    def mc(self, auf, p, f, richtig, falsch, e):
        o = [richtig, *falsch]; assert len(set(o)) == len(o) and 3 <= len(o) <= 5, f
        self.rnd.shuffle(o)
        self._add(auf, {"f": f, "p": p, "o": o, "r": o.index(richtig), "e": e})
    def wf(self, auf, p, aussage, wahr, e):
        self._add(auf, {"f": "Richtig oder falsch? " + aussage, "p": p, "o": ["Richtig", "Falsch"], "r": 0 if wahr else 1, "e": ("Richtig. " if wahr else "Falsch. ") + e})
    def offen(self, auf, p, f, e):
        self._add(auf, {"f": f, "p": p, "e": e})

    # ---------- Bausteine ----------
    def element(self, A, B, i, j, p=2):
        D = Matrix(A) * Matrix(B)
        rechnung = "+".join(f"{num(Fr(str(A[i-1][k])))}\\cdot{'(' if B[k][j-1] < 0 else ''}{num(Fr(str(B[k][j-1])))}{')' if B[k][j-1] < 0 else ''}" for k in range(len(B)))
        self.zahl(1, p, rf"Gegeben sind $A={pm(A)}$ und $B={pm(B)}$. Berechnen Sie das Element $d_{{{i}{j}}}$ der Matrix $D=A\cdot B$.", D[i-1, j-1],
                  rf"Zeile {i} von $A$ mal Spalte {j} von $B$: $d_{{{i}{j}}}={rechnung}={D[i-1,j-1]}$. Gesamt: $A\cdot B={pm(D.tolist())}$.")
    def inverse(self, A, p=2):
        (a, b), (c, d) = A; D = a*d - b*c; assert D in (1, -1) and a != d and b != 0 and c != 0
        inv = Matrix(A).inv().tolist()
        assert Matrix(A) * Matrix(inv) == Matrix([[1,0],[0,1]])
        f1 = [[d*D, b*D], [c*D, a*D]]; f2 = [[a*D, -b*D], [-c*D, d*D]]; f3 = [[-d*D, b*D], [c*D, -a*D]]
        self.mc(1, p, rf"Gegeben ist $A={pm(A)}$. Bestimmen Sie die Inverse $A^{{-1}}$.", f"${pm(inv)}$", [f"${pm(m)}$" for m in (f1, f2, f3)],
                rf"$\det A={a}\cdot{d if d>=0 else f'({d})'}-{b if b>=0 else f'({b})'}\cdot{c if c>=0 else f'({c})'}={D}$. Formel: $A^{{-1}}=\frac{{1}}{{\det A}}\begin{{pmatrix}}d&-b\\-c&a\end{{pmatrix}}={pm(inv)}$. Probe: $A\cdot A^{{-1}}$ ergibt die Einheitsmatrix.")
    def det_k(self, C, weg, p=2):
        k = symbols("k"); M = Matrix([[k if e == "k" else (2*k if e == "2k" else e) for e in z] for z in C])
        lsg = solve(M.det(), k); assert len(lsg) == 1 and lsg[0].is_integer, lsg
        self.zahl(1, p, rf"Gegeben ist $C={pm([[str(e) if isinstance(e, str) else e for e in z] for z in C])}$. Für welchen Wert von $k$ gilt $\det(C)=0$?", int(lsg[0]),
                  rf"{weg} Also $\det C={str(M.det().expand()).replace('*','')}=0$ und damit $k={lsg[0]}$.")
    def rang(self, A, e, p=3):
        r = Matrix(A).rank()
        self.zahl(2, p, rf"Gegeben ist $A={pm(A)}$. Bestimmen Sie den Rang der Matrix $A$.", r, e + rf" Also $\operatorname{{rg}}(A)={r}$.")
        return r
    def lgs(self, Ab, e, p=2):
        M = Matrix(Ab); A = M[:, :-1]; n = A.shape[1]; ra, rab = A.rank(), M.rank()
        opt = ["Keine Lösung", "Genau eine Lösung", "Unendlich viele Lösungen mit einer freien Variable", "Unendlich viele Lösungen mit zwei freien Variablen"]
        richtig = opt[0] if ra < rab else opt[1 + (n - ra)]
        spalten = "c" * n + "|c"
        tab = rf"\left(\begin{{array}}{{{spalten}}}" + r"\\".join("&".join(str(x) for x in z) for z in Ab) + r"\end{array}\right)"
        self.mc(2, p, rf"Ein lineares Gleichungssystem mit {n} Unbekannten hat nach dem Gauß-Verfahren die erweiterte Koeffizientenmatrix $(A|b)={tab}$. Wie viele Lösungen hat das System?",
                richtig, [o for o in opt if o != richtig], e + rf" $\operatorname{{rg}}(A)={ra}$, $\operatorname{{rg}}(A|b)={rab}$, Zahl der Unbekannten $n={n}$.")
    def cramer(self, A, b, var, p=2):
        D = Matrix(A).det(); Ai = Matrix(A); Ai[:, var-1] = Matrix(b); Di = Ai.det(); wert = Rational(Di, D)
        self.zahl(2, p, rf"Gegeben ist das Gleichungssystem ${lin(A[0])}={b[0]}$ und ${lin(A[1])}={b[1]}$. Bestimmen Sie $x_{var}$ mit der Cramerschen Regel.", Fr(int(wert.p), int(wert.q)),
                  rf"$\det A={D}$. In $A$ die Spalte {var} durch die rechte Seite ersetzen: $\det A_{var}={pm(Ai.tolist())}$ hat die Determinante ${Di}$. Also $x_{var}=\frac{{{Di}}}{{{D}}}={num(Fr(int(wert.p), int(wert.q)))}$.")

    def lp(self, sinn, ziel, nb, falsch_bindend, zusatz=None):
        """nb: Liste (a1, a2, '<=' | '>=', b). Offene Aufgabe (5 P) + Zielfunktionswert (2 P) + bindende Nebenbedingungen (2 P)."""
        geraden = [(Fr(a1), Fr(a2), Fr(b)) for a1, a2, _, b in nb] + [(Fr(1), Fr(0), Fr(0)), (Fr(0), Fr(1), Fr(0))]
        def ok(pt):
            return pt[0] >= 0 and pt[1] >= 0 and all((a1*pt[0] + a2*pt[1] <= b) if op == "<=" else (a1*pt[0] + a2*pt[1] >= b) for a1, a2, op, b in nb)
        ecken = set()
        for (a, b_, c), (d, e_, f_) in itertools.combinations(geraden, 2):
            det = a*e_ - b_*d
            if det == 0: continue
            pt = ((c*e_ - b_*f_) / det, (a*f_ - c*d) / det)
            if ok(pt): ecken.add(pt)
        z = lambda pt: ziel[0]*pt[0] + ziel[1]*pt[1]
        ecken = sorted(ecken); werte = sorted(z(pt) for pt in ecken)
        best = werte[-1] if sinn == "max" else werte[0]
        opt = [pt for pt in ecken if z(pt) == best]; assert len(opt) == 1, opt
        # beschränkt in Optimierungsrichtung: beim Maximieren muss der Bereich beschränkt sein
        if sinn == "max": assert any(op == "<=" and a1 > 0 for a1, a2, op, b in nb) and any(op == "<=" and a2 > 0 for a1, a2, op, b in nb)
        else: assert ziel[0] > 0 and ziel[1] > 0
        o = opt[0]; assert o[0].denominator == 1 and o[1].denominator == 1, o
        bindend = [ROEM[i] for i, (a1, a2, op, b) in enumerate(nb) if a1*o[0] + a2*o[1] == b]
        nbtxt = ", ".join(rf"${lin((a1, a2))}{' \\le ' if op == '<=' else ' \\ge '}{b}$ ({ROEM[i]})" for i, (a1, a2, op, b) in enumerate(nb))
        problem = rf"$\{sinn}\ z={lin(ziel)}$ unter den Nebenbedingungen {nbtxt} und $x_1,x_2\ge0$"
        def gerade(i, a1, a2, b):
            if a1 and a2: return rf"({ROEM[i]}) durch $({num(Fr(b, a1))};0)$ und $(0;{num(Fr(b, a2))})$"
            return rf"({ROEM[i]}) senkrecht bei $x_1={num(Fr(b, a1))}$" if a1 else rf"({ROEM[i]}) waagerecht bei $x_2={num(Fr(b, a2))}$"
        eckentxt = ", ".join(rf"$({num(pt[0])};{num(pt[1])})$ mit $z={num(z(pt))}$" for pt in ecken)
        self.offen(3, 5, rf"Gegeben sei das lineare Optimierungsproblem {problem}. Lösen Sie das Problem grafisch auf Papier: Zeichnen Sie die Nebenbedingungen, markieren Sie den zulässigen Bereich und das Optimum. Geben Sie die optimale Lösung $(x_1,x_2)$ an.",
                   rf"Geraden: {', '.join(gerade(i, a1, a2, b) for i, (a1, a2, op, b) in enumerate(nb))}. Ecken des zulässigen Bereichs: {eckentxt}. Die Zielfunktionsgerade wird parallel verschoben, bis sie den Bereich gerade noch berührt: Optimum bei $(x_1,x_2)=({num(o[0])};{num(o[1])})$. Volle Punkte, wenn Geraden, zulässiger Bereich und Optimum stimmen.")
        self.zahl(3, 2, rf"Zum Problem aus der vorigen Teilaufgabe ({problem}): Wie groß ist der optimale Zielfunktionswert $z^*$?", best,
                  rf"Im Optimum $({num(o[0])};{num(o[1])})$ gilt $z^*={num(ziel[0])}\cdot{num(o[0])}+{num(ziel[1])}\cdot{num(o[1])}={num(best)}$.")
        if zusatz: zusatz(problem, ecken, o, best, bindend)
        else:
            name = lambda l: "Nur " + l[0] if len(l) == 1 else " und ".join(l)
            assert all(sorted(fb) != sorted(bindend) for fb in falsch_bindend)
            pruef = ", ".join(rf"({ROEM[i]}): ${num(a1*o[0] + a2*o[1])}{'=' if a1*o[0] + a2*o[1] == b else ('<' if a1*o[0] + a2*o[1] < b else '>')}{b}$" for i, (a1, a2, op, b) in enumerate(nb))
            self.mc(3, 2, rf"Zum selben Problem ({problem}): Welche Nebenbedingungen sind im Optimum bindend (mit Gleichheit erfüllt)?", name(bindend), [name(fb) for fb in falsch_bindend],
                    rf"Optimum $({num(o[0])};{num(o[1])})$ einsetzen: {pruef}. Bindend sind die Nebenbedingungen, die mit Gleichheit erfüllt sind. Eine nicht bindende Nebenbedingung hat den Schattenpreis 0.")
        return ecken, o, best

    def simplex(self, variablen, zeilen, zrow, frage_eintrag, mc_teil, sens):
        """zeilen: [(Basisname, [Koeffizienten..., RS])], zrow: [..., RS]. Pivotspalte = kleinster Wert in Z, Pivotzeile = kleinster Quotient."""
        n = len(variablen); Z = [Fr(v) for v in zrow]; R = [[Fr(v) for v in z] for _, z in zeilen]; basis = [b for b, _ in zeilen]
        ps = min(range(n), key=lambda j: Z[j]); assert Z[ps] < 0 and sorted(Z[:n])[0] != sorted(Z[:n])[1]
        quot = [(r[-1] / r[ps], i) for i, r in enumerate(R) if r[ps] > 0]; quot.sort(); assert len(quot) == 1 or quot[0][0] != quot[1][0]
        pz = quot[0][1]; piv = R[pz][ps]
        neu = [None] * len(R); neu[pz] = [v / piv for v in R[pz]]
        for i, r in enumerate(R):
            if i != pz: neu[i] = [v - r[ps] * w for v, w in zip(r, neu[pz])]
        Zn = [v - Z[ps] * w for v, w in zip(Z, neu[pz])]
        basis_neu = list(basis); basis_neu[pz] = variablen[ps]
        def tab(bas, rows, zr):
            kopf = r"\text{Basis}&" + "&".join(variablen) + r"&\text{RS}"
            body = r"\\".join(b + "&" + "&".join(num(v) for v in r) for b, r in zip(bas, rows))
            return rf"\begin{{array}}{{c|{'c'*n}|c}}{kopf}\\\hline {body}\\\hline Z&{'&'.join(num(v) for v in zr)}\end{{array}}"
        t0, t1 = tab(basis, R, Z), tab(basis_neu, neu, Zn)
        self.tableau = dict(neu=neu, Zn=Zn, basis_neu=basis_neu, ein=variablen[ps], aus=basis[pz], piv=piv)
        kopf = rf"Gegeben sei das folgende Simplextableau für ein lineares Standardmaximierungsproblem (RS = rechte Seite):" + "\n" + f"${t0}$" + "\n"
        qtxt = ", ".join(rf"${num(R[i][-1])}/{num(R[i][ps])}={num(q)}$" for q, i in sorted(quot, key=lambda x: x[1]))
        self.zahl(4, 2, kopf + "Sie führen einen Simplex-Austauschschritt durch. Wie groß ist das Pivotelement?", piv,
                  rf"Pivotspalte: kleinster (negativster) Wert in der Zielfunktionszeile, also ${variablen[ps]}$ mit ${num(Z[ps])}$. Pivotzeile: kleinster Quotient aus rechter Seite und Pivotspalte ({qtxt}), also die Zeile ${basis[pz]}$. Pivotelement: ${num(piv)}$. ${variablen[ps]}$ kommt in die Basis, ${basis[pz]}$ verlässt sie.")
        self.zahl(4, 2, kopf + "Welchen Zielfunktionswert (rechte Seite der Zeile $Z$) hat das Tableau nach dem Austauschschritt?", Zn[-1],
                  rf"Pivotzeile durch das Pivotelement ${num(piv)}$ teilen, dann von jeder anderen Zeile das passende Vielfache abziehen, sodass in der Pivotspalte Nullen stehen. Neues Tableau:" + "\n" + f"${t1}$" + "\n" + rf"Zielfunktionswert: ${num(Zn[-1])}$.")
        zi, sp = frage_eintrag
        ziel_zeile = (Zn if zi == "Z" else neu[basis_neu.index(zi)]); wert = ziel_zeile[-1 if sp == "RS" else variablen.index(sp)]
        zname = "Z" if zi == "Z" else zi; spname = r"\text{RS}" if sp == "RS" else sp
        self.zahl(4, 2, kopf + rf"Welcher Wert steht nach dem Austauschschritt in der Zeile ${zname}$ in der Spalte ${spname}$?", wert,
                  "Neues Tableau nach dem Austauschschritt:\n" + f"${t1}$" + "\n" + rf"In der Zeile ${zname}$, Spalte ${spname}$ steht ${num(wert)}$.")
        optimal = all(v >= 0 for v in Zn[:n])
        if mc_teil == "optimal":
            self.mc(4, 1, kopf + "Ist das Tableau nach einem Austauschschritt optimal?",
                    "Ja, in der Zielfunktionszeile steht kein negativer Wert mehr." if optimal else "Nein, in der Zielfunktionszeile steht noch ein negativer Wert.",
                    ["Nein, in der Zielfunktionszeile steht noch ein negativer Wert." if optimal else "Ja, in der Zielfunktionszeile steht kein negativer Wert mehr.", "Ja, weil der Zielfunktionswert gestiegen ist.", "Nein, weil noch Schlupfvariablen in der Basis sind."],
                    "Neues Tableau:\n" + f"${t1}$" + "\n" + ("Alle Einträge der Zielfunktionszeile sind nicht negativ, die Lösung ist optimal." if optimal else "In der Zielfunktionszeile steht noch ein negativer Wert, ein weiterer Schritt verbessert die Lösung."))
        elif mc_teil == "punkt":
            nvar = [v for v in variablen if v.startswith("x")]
            self.mc(4, 1, kopf + "Welcher Punkt wird durch dieses Ausgangstableau (vor dem Austauschschritt) beschrieben?",
                    rf"Der Ursprung, alle ${','.join(nvar)}$ sind 0.", [rf"Der Punkt mit ${nvar[0]}={num(R[0][-1])}$ und ${nvar[1]}={num(R[1][-1])}$.", "Die optimale Ecke des zulässigen Bereichs.", "Kein zulässiger Punkt."],
                    rf"In der Basis stehen nur die Schlupfvariablen. Alle Strukturvariablen sind Nichtbasisvariablen und haben den Wert 0: Das ist der Ursprung mit $Z=0$.")
        elif mc_teil == "basis":
            andere = [v for v in variablen if v not in (variablen[ps],)]
            self.mc(4, 1, kopf + "Welche Variable kommt beim Austauschschritt neu in die Basis, und welche verlässt sie?",
                    rf"${variablen[ps]}$ kommt in die Basis, ${basis[pz]}$ verlässt sie.", [rf"${basis[pz]}$ kommt in die Basis, ${variablen[ps]}$ verlässt sie.", rf"${variablen[ps]}$ kommt in die Basis, ${basis[1 - pz]}$ verlässt sie.", rf"${[v for v in variablen if v.startswith('x') and v != variablen[ps]][0]}$ kommt in die Basis, ${basis[pz]}$ verlässt sie."],
                    rf"Die Pivotspalte (negativster Wert in $Z$) bestimmt die eintretende Variable ${variablen[ps]}$. Die Pivotzeile (kleinster Quotient: {qtxt}) bestimmt die austretende Variable ${basis[pz]}$.")
        sens(self)

    def schreiben_pruefen(self):
        summe = {}
        for d in self.a: summe[d["t"]] = summe.get(d["t"], 0) + d["p"]
        assert list(summe.values()) == [9] * 5, (self.nr, summe)
        return self.a

def schreiben(klausuren):
    daten = [k.schreiben_pruefen() for k in klausuren]
    kopf = 'import type { ProbeAufgabe } from "../gvwlProbeklausuren.ts";\n\n// Erzeugt und nachgerechnet mit scripts/qm-probeklausuren/erzeugen.py. Nicht von Hand ändern.\n'
    text = kopf + "export const QM_ROH: ProbeAufgabe[][] = [\n" + ",\n".join("  [\n" + ",\n".join("    " + json.dumps(a, ensure_ascii=False) for a in k) + ",\n  ]" for k in daten) + ",\n];\n"
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/lib/qm/klausuren.ts"), "w", encoding="utf-8").write(text)
    for k in daten: print(len(k), "Teilaufgaben,", sum(a["p"] for a in k), "Punkte")
