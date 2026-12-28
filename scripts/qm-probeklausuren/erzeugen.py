from basis import *

EXCEL = ["MINV", "MMULT", "MDET", "MTRANS"]
def excel(k, frage, richtig, e):
    k.mc(1, 1, frage, richtig, [x for x in EXCEL if x != richtig], e)
def dim(k, frage, richtig, falsch, e): k.mc(1, 1, frage, richtig, falsch, e)
REG = r"$\beta^*=(X^TX)^{-1}X^Ty$"
def schatten(preis, delta, grenze, richtung="erhöht"):
    def f(k):
        d = Fr(preis) * delta * (1 if richtung == "erhöht" else -1)
        k.zahl(4, 2, rf"Zu einem optimal gelösten Maximierungsproblem zeigt der Excel-Sensitivitätsbericht für eine Nebenbedingung den Schattenpreis ${num(preis)}$ (zulässige {'Erhöhung' if richtung == 'erhöht' else 'Verringerung'}: ${grenze}$). Die rechte Seite dieser Nebenbedingung wird um ${delta}$ Einheiten {richtung}. Um wie viel ändert sich der optimale Zielfunktionswert? (Abnahme mit Minuszeichen eingeben.)", d,
               rf"Der Schattenpreis gibt die Änderung des Zielfunktionswerts je Einheit der rechten Seite an, solange die Änderung im zulässigen Bereich bleibt (${delta}\le{grenze}$). Änderung: ${num(preis)}\cdot{'(-' if d < 0 else ''}{delta}{')' if d < 0 else ''}={num(d)}$.")
    return f

K = [Klausur(i) for i in range(1, 8)]

# ================= Klausur 1 =================
k = K[0]
A, B = [[2,5],[1,3]], [[1,0,2],[3,-1,1]]
k.element(A, B, 2, 3)
k.inverse(A)
dim(k, r"Mit $A$ ($2\times2$) und $B$ ($2\times3$): Welche Dimension hat die Matrix $D=A\cdot B\cdot B^T$?", r"$2\times2$", [r"$2\times3$", r"$3\times3$", "Das Produkt ist nicht definiert."],
    r"$(2\times2)\cdot(2\times3)\cdot(3\times2)$: Die inneren Dimensionen passen jeweils, übrig bleiben die äußeren: $2\times2$.")
k.det_k([[1,2,0],[0,"k",1],[2,0,1]], r"Entwicklung nach der ersten Zeile: $1\cdot(k\cdot1-1\cdot0)-2\cdot(0\cdot1-1\cdot2)+0=k+4$.")
excel(k, "Welche Excel-Funktion berechnet die Inverse einer Matrix?", "MINV", "MINV() berechnet die Inverse (englisch MINVERSE). MMULT multipliziert Matrizen, MDET berechnet die Determinante, MTRANS transponiert.")
k.wf(1, 1, r"Für zwei quadratische Matrizen gleicher Größe gilt immer $A\cdot B=B\cdot A$.", False, "Die Matrizenmultiplikation ist im Allgemeinen nicht kommutativ. Die Reihenfolge der Faktoren darf nicht vertauscht werden.")
assert Matrix([[1,2,1],[2,4,2]]).rank() == 1
k.rang([[1,2,1],[2,4,2],[1,0,3]], "Zeile 2 ist das Doppelte von Zeile 1 und fällt beim Gauß-Verfahren weg (Nullzeile). Zeile 3 ist kein Vielfaches von Zeile 1, es bleiben zwei linear unabhängige Zeilen.")
k.lgs([[1,2,1,4],[0,1,3,2],[0,0,0,0]], r"Die letzte Zeile ist eine Nullzeile ($0=0$) und immer erfüllt. Es bleiben 2 Gleichungen für 3 Unbekannte, also ist eine Variable frei wählbar.")
k.mc(2, 2, r"Wie lautet die Formel zur Bestimmung der $\beta$-Gewichte in der multiplen linearen Regression?", REG, [r"$\beta^*=(XX^T)^{-1}Xy$", r"$\beta^*=X^{-1}y$", r"$\beta^*=(X^TX)X^Ty$"],
     r"$\beta^*=(X^TX)^{-1}X^Ty$. $y$ ist der Vektor der beobachteten Werte der zu erklärenden Größe, $X$ die Matrix der Beobachtungen der erklärenden Größen, ergänzt um eine Einserspalte für $\beta_0$. $X$ ist in der Regel nicht quadratisch, deshalb gibt es $X^{-1}$ nicht.")
k.wf(2, 1, r"Im $\mathbb{R}^n$ sind $n$ Vektoren immer linear unabhängig.", False, "Vektoren können Vielfache voneinander oder sogar gleich sein, dann sind sie linear abhängig.")
k.wf(2, 1, r"Ein lineares Gleichungssystem hat keine Lösung, wenn $\operatorname{rg}(A)<\operatorname{rg}(A|b)$ gilt.", True, r"Dann enthält das System nach dem Gauß-Verfahren eine Zeile der Form $0=c$ mit $c\ne0$, also einen Widerspruch.")
k.lp("max", (3,2), [(1,1,"<=",5),(1,3,"<=",9),(1,0,"<=",4)], [["I","II"],["II","III"],["III"]])
k.simplex(["x_1","x_2","s_1","s_2"], [("s_1",[1,2,1,0,6]),("s_2",[4,2,0,1,8])], [-8,-5,0,0,0], ("s_1","RS"), "punkt", schatten(Fr(3,2), 4, 12))
k.offen(5, 5, "Ein Unternehmen kann vier Projekte P1 bis P4 durchführen. Die erwarteten Gewinne sind 8, 5, 6 und 4 (in Tsd. €), die Kosten 5, 3, 4 und 2 (in Tsd. €). Das Budget beträgt 9 Tsd. €. P1 und P2 schließen sich gegenseitig aus. P4 kann nur durchgeführt werden, wenn auch P3 durchgeführt wird. Der Gesamtgewinn soll maximal werden. Formulieren Sie das Optimierungsmodell (Entscheidungsvariablen, Zielfunktion, Nebenbedingungen). Sie müssen es nicht lösen.",
        r"Entscheidungsvariablen: $x_i\in\{0,1\}$ für $i=1,\dots,4$ (1 = Projekt wird durchgeführt). Zielfunktion: $\max z=8x_1+5x_2+6x_3+4x_4$. Nebenbedingungen: (I) Budget $5x_1+3x_2+4x_3+2x_4\le9$, (II) $x_1+x_2\le1$, (III) $x_4\le x_3$, (IV) $x_i\in\{0,1\}$. Je 1 Punkt für Variablen mit Binärbedingung, Zielfunktion und jede der drei Nebenbedingungen.")
k.mc(5, 2, r"Mit Binärvariablen $x_A,x_B\in\{0,1\}$: Welche Nebenbedingung bildet die Regel „Wenn A gewählt wird, muss auch B gewählt werden“ ab?", r"$x_A\le x_B$", [r"$x_A\ge x_B$", r"$x_A+x_B\le1$", r"$x_A+x_B\ge1$"],
     r"Bei $x_A=1$ erzwingt $x_A\le x_B$, dass $x_B=1$ ist. Bei $x_A=0$ ist $x_B$ frei. $x_A+x_B\le1$ würde verbieten, beide zu wählen.")
k.mc(5, 1, "Ein Händler lässt mit einem Optimierungsmodell berechnen, welche Produkte er ins Sortiment aufnehmen soll. Welche Art von Analytics ist das?", "Präskriptive Analytics", ["Deskriptive Analytics", "Prädiktive Analytics"],
     "Präskriptiv: Es wird eine Entscheidung optimiert und empfohlen („Was soll getan werden?“). Deskriptiv beschreibt die Vergangenheit, prädiktiv sagt die Zukunft vorher.")
k.wf(5, 1, "Fügt man der Zielfunktion eines Optimierungsproblems eine Konstante hinzu, ändert sich die optimale Lösung.", False, "Eine Konstante verschiebt nur den Zielfunktionswert. Die optimalen Werte der Entscheidungsvariablen bleiben gleich.")

# ================= Klausur 2 =================
k = K[1]
A, B = [[3,5],[1,2]], [[2,1,0],[-1,3,2]]
k.element(A, B, 2, 2)
k.inverse(A)
dim(k, r"Gegeben sind $A$ ($2\times2$) und $B$ ($2\times3$). Welche der folgenden Operationen ist NICHT definiert?", r"$B\cdot A$", [r"$A\cdot B$", r"$B\cdot B^T$", r"$B^T\cdot A$"],
    r"Bei $B\cdot A$ trifft $(2\times3)$ auf $(2\times2)$: Die Spaltenzahl von $B$ (3) passt nicht zur Zeilenzahl von $A$ (2). Die anderen Produkte sind definiert.")
k.det_k([[1,0,2],[3,"k",1],[1,2,1]], r"Entwicklung nach der ersten Zeile: $1\cdot(k\cdot1-1\cdot2)-0+2\cdot(3\cdot2-k\cdot1)=k-2+12-2k=10-k$.")
excel(k, "Welche Excel-Funktion multipliziert zwei Matrizen miteinander?", "MMULT", "MMULT() berechnet das Matrizenprodukt. MINV liefert die Inverse, MDET die Determinante, MTRANS die transponierte Matrix.")
k.wf(1, 1, r"Für Matrizen mit passenden Dimensionen gilt $(A\cdot B)^T=B^T\cdot A^T$.", True, "Beim Transponieren eines Produkts dreht sich die Reihenfolge der Faktoren um.")
assert Matrix([[1,0,2,1]]) + Matrix([[0,1,1,3]]) == Matrix([[1,1,3,4]])
k.rang([[1,0,2,1],[0,1,1,3],[1,1,3,4]], "Zeile 3 ist die Summe von Zeile 1 und Zeile 2 und fällt beim Gauß-Verfahren weg. Die Zeilen 1 und 2 sind linear unabhängig.")
k.cramer([[2,1],[1,3]], [7,11], 1)
k.mc(2, 2, r"In der Regressionsformel $\beta^*=(X^TX)^{-1}X^Ty$: Was ist die Matrix $X$?", "Die Matrix der beobachteten Werte der erklärenden Größen, ergänzt um eine Einserspalte", ["Der Vektor der beobachteten Werte der zu erklärenden Größe", "Die Matrix der geschätzten Regressionsgewichte", "Die Einheitsmatrix mit so vielen Zeilen wie Beobachtungen"],
     r"$X$ enthält je Beobachtung eine Zeile mit den Werten der erklärenden Größen und vorne eine 1 für die Konstante $\beta_0$. $y$ ist der Vektor der zu erklärenden Größe.")
k.wf(2, 1, r"Eine quadratische Matrix mit $\det(A)=0$ besitzt eine Inverse.", False, r"Eine Matrix ist genau dann invertierbar, wenn ihre Determinante ungleich null ist (voller Rang).")
k.wf(2, 1, "Ein lineares Gleichungssystem mit mehr Unbekannten als Gleichungen kann nicht eindeutig lösbar sein.", True, "Der Rang ist höchstens so groß wie die Zahl der Gleichungen, also kleiner als die Zahl der Unbekannten. Es gibt dann keine Lösung oder unendlich viele (freie Variablen).")
k.lp("min", (2,3), [(1,1,">=",4),(1,0,">=",1),(0,1,">=",1),(1,2,"<=",10)], [["I","II"],["II","III"],["I","IV"]])
def sens2(k):
    k.mc(4, 2, "Zu einem optimal gelösten Maximierungsproblem zeigt der Sensitivitätsbericht die Schattenpreise: NB I: 0, NB II: 1,5, NB III: 1. Die zulässige Erhöhung beträgt bei allen mindestens 6. Die rechte Seite einer Nebenbedingung darf um 4 Einheiten erhöht werden. Welche wählen Sie, und um wie viel steigt der Zielfunktionswert?",
         "NB II, der Zielfunktionswert steigt um 6.", ["NB III, der Zielfunktionswert steigt um 4.", "NB I, der Zielfunktionswert steigt um 4.", "NB II, der Zielfunktionswert steigt um 1,5."],
         r"Man wählt die Nebenbedingung mit dem höchsten Schattenpreis. Die Erhöhung um 4 liegt im zulässigen Bereich, also steigt der Zielfunktionswert um $1{,}5\cdot4=6$. NB I ist nicht bindend (Schattenpreis 0), eine Lockerung bringt dort nichts.")
k.simplex(["x_1","x_2","s_1","s_2","s_3"], [("s_1",[1,0,1,0,0,4]),("s_2",[0,2,0,1,0,12]),("s_3",[3,2,0,0,1,18])], [-3,-5,0,0,0,0], ("s_3","RS"), "optimal", sens2)
k.offen(5, 5, "Eine Schreinerei stellt Tische und Stühle her. Ein Tisch bringt 40 € Gewinn, ein Stuhl 30 €. Ein Tisch braucht 4 Einheiten Holz und 2 Arbeitsstunden, ein Stuhl 2 Einheiten Holz und 3 Arbeitsstunden. Verfügbar sind 80 Einheiten Holz und 60 Arbeitsstunden. Es können höchstens 15 Tische verkauft werden, und es sollen mindestens doppelt so viele Stühle wie Tische hergestellt werden. Der Gewinn soll maximal werden. Formulieren Sie das Optimierungsmodell (Entscheidungsvariablen, Zielfunktion, Nebenbedingungen). Sie müssen es nicht lösen.",
        r"Entscheidungsvariablen: $x_1$ = Anzahl Tische, $x_2$ = Anzahl Stühle. Zielfunktion: $\max z=40x_1+30x_2$. Nebenbedingungen: (I) Holz $4x_1+2x_2\le80$, (II) Arbeit $2x_1+3x_2\le60$, (III) $x_1\le15$, (IV) $x_2\ge2x_1$, dazu $x_1,x_2\ge0$. Je 1 Punkt für Variablen mit Nichtnegativität, Zielfunktion, (I) und (II) zusammen, (III) und (IV).")
k.mc(5, 2, r"Mit Binärvariablen $x_A,x_B\in\{0,1\}$: Welche Nebenbedingung bildet die Regel „A und B dürfen nicht gleichzeitig gewählt werden“ ab?", r"$x_A+x_B\le1$", [r"$x_A+x_B\ge1$", r"$x_A\le x_B$", r"$x_A=x_B$"],
     r"Die Summe darf höchstens 1 sein, also höchstens eine der beiden. $x_A+x_B\ge1$ hieße „mindestens eine“, $x_A=x_B$ hieße „nur zusammen“.")
k.mc(5, 1, "Ein Supermarkt schätzt aus den Verkaufsdaten der letzten Jahre, wie viel Eis im nächsten Juli verkauft wird. Welche Art von Analytics ist das?", "Prädiktive Analytics", ["Deskriptive Analytics", "Präskriptive Analytics"],
     "Prädiktiv: Aus Daten wird eine Vorhersage abgeleitet („Was wird passieren?“). Eine Entscheidungsempfehlung (präskriptiv) wird hier noch nicht berechnet.")
k.wf(5, 1, "Eine Nebenbedingung, die im Optimum nicht bindend ist, hat den Schattenpreis 0.", True, "Von einer nicht ausgeschöpften Ressource ist noch etwas übrig. Eine weitere Einheit davon verbessert den Zielfunktionswert nicht.")

# ================= Klausur 3 =================
k = K[2]
A, B = [[1,2],[2,3]], [[4,0,1],[1,2,-1]]
k.element(A, B, 1, 3)
k.inverse(A)
dim(k, r"Mit $A$ ($2\times2$) und $B$ ($2\times3$): Welche Dimension hat die Matrix $D=B^T\cdot A\cdot B$?", r"$3\times3$", [r"$2\times2$", r"$3\times2$", "Das Produkt ist nicht definiert."],
    r"$(3\times2)\cdot(2\times2)\cdot(2\times3)$: Die inneren Dimensionen passen, übrig bleiben die äußeren: $3\times3$.")
k.det_k([["k",2,1],[0,1,3],[2,0,2]], r"Entwicklung nach der ersten Zeile: $k\cdot(1\cdot2-3\cdot0)-2\cdot(0\cdot2-3\cdot2)+1\cdot(0\cdot0-1\cdot2)=2k+12-2=2k+10$.")
excel(k, "Welche Excel-Funktion berechnet die Determinante einer Matrix?", "MDET", "MDET() berechnet die Determinante. MINV liefert die Inverse, MMULT das Matrizenprodukt, MTRANS die transponierte Matrix.")
k.wf(1, 1, "Die Determinante ist nur für quadratische Matrizen definiert.", True, "Determinante und Inverse gibt es nur für quadratische Matrizen.")
assert Matrix([[1,2,0],[0,1,1],[1,0,1]]).det() == 3
k.rang([[1,2,0],[0,1,1],[1,0,1]], r"Die Determinante ist $1\cdot(1-0)-2\cdot(0-1)+0=3\ne0$. Die Matrix hat also vollen Rang (mit Gauß bleibt keine Nullzeile).")
k.lgs([[1,1,2,3],[0,1,1,1],[0,0,0,5]], r"Die letzte Zeile lautet $0=5$, das ist ein Widerspruch.")
k.mc(2, 2, r"Die Matrix $X$ und der Vektor $y$ einer Regression stehen in Excel in den Bereichen X und y. Mit welcher Formel berechnet man $\beta^*=(X^TX)^{-1}X^Ty$?", "=MMULT(MINV(MMULT(MTRANS(X);X));MMULT(MTRANS(X);y))", ["=MMULT(MINV(MMULT(X;MTRANS(X)));MMULT(X;y))", "=MINV(MMULT(MTRANS(X);X))*MTRANS(X)*y", "=MMULT(MDET(MMULT(MTRANS(X);X));MMULT(MTRANS(X);y))"],
     r"Von innen nach außen: MTRANS(X) ist $X^T$, MMULT(MTRANS(X);X) ist $X^TX$, MINV davon die Inverse. Das wird mit $X^Ty$ = MMULT(MTRANS(X);y) multipliziert. Matrizenprodukte brauchen MMULT, das Zeichen * rechnet nur elementweise.")
k.wf(2, 1, r"Gilt $\operatorname{rg}(A)=\operatorname{rg}(A|b)=n$ (Zahl der Unbekannten), so ist das Gleichungssystem eindeutig lösbar.", True, "Gleiche Ränge bedeuten Lösbarkeit, und bei Rang = Zahl der Unbekannten gibt es keine freie Variable.")
k.wf(2, 1, "Vertauscht man zwei Zeilen einer Matrix, so ändert sich ihr Rang.", False, "Elementare Zeilenumformungen (Vertauschen, Vervielfachen, Addieren von Zeilen) ändern den Rang nicht. Darauf beruht das Gauß-Verfahren.")
k.lp("max", (1,2), [(1,1,"<=",6),(0,1,"<=",4),(2,1,"<=",10)], [["I","III"],["II","III"],["II"]])
k.simplex(["x_1","x_2","s_1","s_2"], [("s_1",[2,1,1,0,10]),("s_2",[1,1,0,1,8])], [-6,-4,0,0,0], ("s_2","RS"), "basis", schatten(2, 3, 5, "verringert"))
k.offen(5, 5, "Für eine Wanderung stehen fünf Gegenstände zur Wahl: Zelt (Nutzen 10, Gewicht 4 kg), Kocher (6, 2 kg), Kamera (5, 1 kg), Buch (2, 1 kg) und Regenjacke (7, 1 kg). Der Rucksack darf höchstens 6 kg wiegen. Der Kocher ist nur sinnvoll, wenn auch das Zelt mitkommt. Kamera und Buch sollen nicht beide mitgenommen werden. Es sollen mindestens 3 Gegenstände eingepackt werden. Der Gesamtnutzen soll maximal werden. Formulieren Sie das Optimierungsmodell (Entscheidungsvariablen, Zielfunktion, Nebenbedingungen). Sie müssen es nicht lösen.",
        r"Entscheidungsvariablen: $x_Z,x_{Ko},x_{Ka},x_B,x_R\in\{0,1\}$ (1 = Gegenstand kommt mit). Zielfunktion: $\max z=10x_Z+6x_{Ko}+5x_{Ka}+2x_B+7x_R$. Nebenbedingungen: (I) Gewicht $4x_Z+2x_{Ko}+x_{Ka}+x_B+x_R\le6$, (II) $x_{Ko}\le x_Z$, (III) $x_{Ka}+x_B\le1$, (IV) $x_Z+x_{Ko}+x_{Ka}+x_B+x_R\ge3$. Je 1 Punkt für Variablen mit Binärbedingung und Zielfunktion, Gewicht, (II), (III) und (IV).")
k.mc(5, 2, r"Mit Binärvariablen $x_D,x_E\in\{0,1\}$: Welche Nebenbedingung bildet die Regel „D und E dürfen nur zusammen gewählt werden“ ab?", r"$x_D=x_E$", [r"$x_D+x_E\le1$", r"$x_D\le x_E$", r"$x_D+x_E\ge1$"],
     r"„Nur zusammen“ heißt: entweder beide oder keiner, also $x_D=x_E$. $x_D\le x_E$ würde E allein erlauben.")
k.mc(5, 1, "Ein Bericht zeigt, wie sich der Umsatz eines Unternehmens im letzten Quartal auf die Filialen verteilt hat. Welche Art von Analytics ist das?", "Deskriptive Analytics", ["Prädiktive Analytics", "Präskriptive Analytics"],
     "Deskriptiv: Es wird beschrieben, was passiert ist. Es gibt weder eine Vorhersage (prädiktiv) noch eine Handlungsempfehlung (präskriptiv).")
k.wf(5, 1, "Hat ein lineares Optimierungsproblem eine optimale Lösung und der zulässige Bereich Ecken, dann ist auch mindestens eine Ecke optimal.", True, "Deshalb genügt es beim grafischen Verfahren und beim Simplex-Algorithmus, die Ecken des zulässigen Bereichs zu betrachten.")

# ================= Klausur 4 =================
k = K[3]
A, B = [[4,1],[3,1]], [[1,2,0],[0,-2,5]]
k.element(A, B, 2, 2)
k.inverse(A)
dim(k, r"Gegeben sind $A$ ($2\times2$), $B$ ($2\times3$) und $C$ ($3\times3$). Welche der folgenden Operationen ist NICHT definiert?", r"$A+C$", [r"$A\cdot B$", r"$B\cdot C$", r"$B^T\cdot A$"],
    r"Addieren kann man nur Matrizen mit gleichen Dimensionen, $A$ ist $2\times2$ und $C$ ist $3\times3$. Die Produkte sind alle definiert, weil die inneren Dimensionen passen.")
k.det_k([[2,1,0],["k",3,1],[0,2,1]], r"Entwicklung nach der ersten Zeile: $2\cdot(3\cdot1-1\cdot2)-1\cdot(k\cdot1-1\cdot0)+0=2-k$.")
excel(k, "Welche Excel-Funktion transponiert eine Matrix?", "MTRANS", "MTRANS() vertauscht Zeilen und Spalten. MINV liefert die Inverse, MMULT das Matrizenprodukt, MDET die Determinante.")
k.wf(1, 1, r"Für invertierbare Matrizen gleicher Größe gilt $(A\cdot B)^{-1}=A^{-1}\cdot B^{-1}$.", False, r"Richtig ist $(A\cdot B)^{-1}=B^{-1}\cdot A^{-1}$: Die Reihenfolge dreht sich um, wie beim Transponieren.")
k.rang([[2,4,6],[1,2,3],[3,6,9]], "Alle Zeilen sind Vielfache von $(1,2,3)$. Beim Gauß-Verfahren bleibt nur eine Zeile übrig.")
k.cramer([[3,2],[1,4]], [12,14], 2)
k.zahl(2, 2, r"Eine multiple lineare Regression erklärt den Umsatz durch drei Größen (Preis, Werbung, Fläche) und enthält eine Konstante $\beta_0$. Wie viele $\beta$-Gewichte werden geschätzt?", 4,
       r"Je erklärender Größe ein Gewicht plus die Konstante: $3+1=4$. Entsprechend hat $X$ vier Spalten (eine Einserspalte und drei Datenspalten).")
k.wf(2, 1, "Ein lineares Gleichungssystem mit 3 Gleichungen kann höchstens 3 gebundene Variablen haben.", True, r"Die Zahl der gebundenen Variablen ist der Rang, und der ist höchstens so groß wie die Zahl der Gleichungen.")
k.wf(2, 1, r"Ein lineares Gleichungssystem hat keine Lösung, wenn $\operatorname{rg}(A)=\operatorname{rg}(A|b)$ gilt.", False, r"Bei gleichen Rängen gibt es mindestens eine Lösung. Keine Lösung gibt es nur bei $\operatorname{rg}(A)<\operatorname{rg}(A|b)$.")
k.lp("max", (4,3), [(2,1,"<=",8),(1,2,"<=",10),(1,0,"<=",3)], [["I","III"],["II","III"],["I"]])
def sens4(k):
    k.mc(4, 2, "Im Excel-Sensitivitätsbericht eines Maximierungsproblems hat die Variable $x_3$ den Endwert 0 und die reduzierten Kosten −2,5. Was bedeutet das?",
         "Der Zielfunktionskoeffizient von $x_3$ müsste um mehr als 2,5 steigen, damit sich $x_3$ in der optimalen Lösung lohnt.", ["Der Zielfunktionswert steigt um 2,5, wenn man eine Einheit von $x_3$ in die Lösung zwingt.", "Die rechte Seite jeder Nebenbedingung darf um 2,5 sinken.", "$x_3$ ist eine Basisvariable mit dem Wert 2,5."],
         "Reduzierte Kosten gibt es bei Variablen mit Endwert 0. Sie zeigen, um wie viel der Zielfunktionskoeffizient besser werden muss, damit die Variable in die Lösung kommt. Zwingt man $x_3$ trotzdem in die Lösung, sinkt der Zielfunktionswert je Einheit um 2,5.")
k.simplex(["x_1","x_2","x_3","s_1","s_2"], [("s_1",[1,1,1,1,0,40]),("s_2",[2,4,0,0,1,60])], [-2,-3,-1,0,0,0], ("Z","x_1"), "optimal", sens4)
k.offen(5, 5, "Ein Hersteller mischt 10 kg Müsli aus Haferflocken und Nüssen. Haferflocken kosten 2 € je kg und enthalten 10 % Eiweiß, Nüsse kosten 8 € je kg und enthalten 20 % Eiweiß. Die Mischung soll mindestens 1,4 kg Eiweiß enthalten und höchstens 6 kg Haferflocken. Die Kosten sollen minimal werden. Formulieren Sie das Optimierungsmodell (Entscheidungsvariablen, Zielfunktion, Nebenbedingungen). Sie müssen es nicht lösen.",
        r"Entscheidungsvariablen: $x_H$ = kg Haferflocken, $x_N$ = kg Nüsse. Zielfunktion: $\min z=2x_H+8x_N$. Nebenbedingungen: (I) Menge $x_H+x_N=10$, (II) Eiweiß $0{,}1x_H+0{,}2x_N\ge1{,}4$, (III) $x_H\le6$, dazu $x_H,x_N\ge0$. Je 1 Punkt für Variablen mit Nichtnegativität, Zielfunktion (min!), (I), (II) und (III).")
k.mc(5, 2, r"Mit Binärvariablen $x_A,x_B,x_C\in\{0,1\}$: Welche Nebenbedingung bildet die Regel „Mindestens zwei der drei Optionen müssen gewählt werden“ ab?", r"$x_A+x_B+x_C\ge2$", [r"$x_A+x_B+x_C\le2$", r"$x_A+x_B+x_C=2$", r"$x_A\cdot x_B\cdot x_C\ge2$"],
     r"Die Summe der Binärvariablen zählt die gewählten Optionen. „Mindestens zwei“ heißt $\ge2$. $=2$ wäre „genau zwei“, das Produkt wäre außerdem nicht linear.")
k.mc(5, 1, "Welche Frage beantwortet prädiktive Analytics?", "Was wird voraussichtlich passieren?", ["Was ist passiert?", "Was soll getan werden?"],
     "Deskriptiv: Was ist passiert? Prädiktiv: Was wird passieren? Präskriptiv: Was soll getan werden?")
k.wf(5, 1, "Fügt man einem Maximierungsproblem eine zusätzliche Nebenbedingung hinzu, kann der optimale Zielfunktionswert dadurch steigen.", False, "Eine zusätzliche Nebenbedingung kann den zulässigen Bereich nur verkleinern oder gleich lassen. Der optimale Wert bleibt gleich oder wird schlechter.")

# ================= Klausur 5 =================
k = K[4]
A, B = [[5,2],[2,1]], [[1,-1,2],[0,3,1]]
k.element(A, B, 1, 2)
k.inverse(A)
dim(k, r"Mit $A$ ($2\times2$), $B$ ($2\times3$) und $C$ ($3\times3$): Welche Dimension hat die Matrix $D=A\cdot B\cdot C$?", r"$2\times3$", [r"$2\times2$", r"$3\times3$", "Das Produkt ist nicht definiert."],
    r"$(2\times2)\cdot(2\times3)\cdot(3\times3)$: Die inneren Dimensionen passen, übrig bleiben die äußeren: $2\times3$.")
k.det_k([[3,"k",0],[2,1,1],[0,3,1]], r"Entwicklung nach der ersten Zeile: $3\cdot(1\cdot1-1\cdot3)-k\cdot(2\cdot1-1\cdot0)+0=-6-2k$.")
k.mc(1, 1, r"Das Gleichungssystem $A\cdot x=b$ (mit invertierbarer Matrix $A$) soll in Excel über $x=A^{-1}\cdot b$ gelöst werden. Welche Funktionen braucht man dafür?", "MINV und MMULT", ["MDET und MMULT", "MTRANS und MINV", "MDET und MTRANS"],
     "MINV(A) liefert die Inverse, MMULT(MINV(A);b) multipliziert sie mit der rechten Seite.")
k.wf(1, 1, "Eine quadratische Matrix mit zwei gleichen Zeilen hat die Determinante 0.", True, "Gleiche Zeilen sind linear abhängig, die Matrix hat keinen vollen Rang und ist nicht invertierbar.")
M5 = Matrix([[1,1,0,2],[0,1,1,1],[1,2,1,3],[2,3,1,5]])
assert M5[2,:] == M5[0,:] + M5[1,:] and M5[3,:] == 2*M5[0,:] + M5[1,:]
k.rang(M5.tolist(), "Zeile 3 ist Zeile 1 plus Zeile 2, Zeile 4 ist zweimal Zeile 1 plus Zeile 2. Beide fallen beim Gauß-Verfahren weg, die Zeilen 1 und 2 sind linear unabhängig.")
k.lgs([[1,0,2,1],[0,1,1,2],[0,0,1,3]], "Es gibt keine Nullzeile und keinen Widerspruch. Jede Unbekannte ist gebunden, man löst von unten nach oben auf.")
k.mc(2, 2, r"Welche Eigenschaft haben die mit $\beta^*=(X^TX)^{-1}X^Ty$ berechneten Regressionsgewichte?", "Sie machen die Summe der quadrierten Abweichungen zwischen beobachteten und geschätzten Werten minimal.", ["Sie machen die Summe der Abweichungen zwischen beobachteten und geschätzten Werten maximal.", "Sie sorgen dafür, dass alle Beobachtungen genau auf der Regressionsgeraden liegen.", "Sie machen die Determinante von $X^TX$ minimal."],
     "Die Formel ist die Lösung der Methode der kleinsten Quadrate: Die Summe der quadrierten Residuen wird minimiert. Die Beobachtungen liegen in der Regel nicht genau auf der Geraden.")
k.wf(2, 1, "Ein lineares Gleichungssystem mit mehr Gleichungen als Unbekannten hat nie eine Lösung.", False, "Gleichungen können voneinander abhängen (z. B. Vielfache sein). Entscheidend sind die Ränge, nicht die Zahl der Gleichungen.")
k.wf(2, 1, r"Drei Vektoren im $\mathbb{R}^2$ sind immer linear abhängig.", True, r"Im $\mathbb{R}^2$ gibt es höchstens zwei linear unabhängige Vektoren. Ein dritter lässt sich immer aus den anderen kombinieren (oder schon zwei sind abhängig).")
k.lp("min", (3,1), [(1,1,">=",3),(2,1,">=",4),(1,0,"<=",4),(0,1,"<=",5)], [["I","II"],["I"],["II","IV"]])
def sens5(k):
    k.zahl(4, 2, "Im Excel-Sensitivitätsbericht eines optimal gelösten Maximierungsproblems steht bei einer Nebenbedingung vom Typ ≤: Endwert 10, rechte Seite 14. Wie groß ist der Schattenpreis dieser Nebenbedingung?", 0,
           "Der Endwert (10) liegt unter der rechten Seite (14): Die Nebenbedingung ist nicht bindend, es sind noch 4 Einheiten übrig. Eine zusätzliche Einheit bringt nichts, der Schattenpreis ist 0.")
k.simplex(["x_1","x_2","s_1","s_2"], [("s_1",[1,2,1,0,14]),("s_2",[5,2,0,1,30])], [-5,-4,0,0,0], ("s_1","x_2"), "punkt", sens5)
k.offen(5, 5, "Ein Händler will neue Lager eröffnen. Zur Wahl stehen die Standorte A, B, C und D mit Fixkosten von 50, 40, 60 und 30 (in Tsd. €) und Kapazitäten von 100, 80, 120 und 60 Paletten. Insgesamt werden mindestens 200 Paletten Kapazität gebraucht. Es sollen höchstens 3 Standorte eröffnet werden. A und D liegen nah beieinander und sollen nicht beide eröffnet werden. Die Fixkosten sollen minimal werden. Formulieren Sie das Optimierungsmodell (Entscheidungsvariablen, Zielfunktion, Nebenbedingungen). Sie müssen es nicht lösen.",
        r"Entscheidungsvariablen: $x_A,x_B,x_C,x_D\in\{0,1\}$ (1 = Standort wird eröffnet). Zielfunktion: $\min z=50x_A+40x_B+60x_C+30x_D$. Nebenbedingungen: (I) Kapazität $100x_A+80x_B+120x_C+60x_D\ge200$, (II) $x_A+x_B+x_C+x_D\le3$, (III) $x_A+x_D\le1$. Je 1 Punkt für Variablen mit Binärbedingung, Zielfunktion (min!), (I), (II) und (III).")
k.mc(5, 2, r"Mit Binärvariablen $x_A,x_B,x_C\in\{0,1\}$: Welche Nebenbedingung bildet die Regel „Genau eine der drei Optionen muss gewählt werden“ ab?", r"$x_A+x_B+x_C=1$", [r"$x_A+x_B+x_C\le1$", r"$x_A+x_B+x_C\ge1$", r"$x_A=x_B=x_C$"],
     r"Die Summe zählt die gewählten Optionen, „genau eine“ heißt $=1$. $\le1$ wäre „höchstens eine“ (auch keine), $\ge1$ wäre „mindestens eine“.")
k.mc(5, 1, "Worin unterscheidet sich präskriptive von prädiktiver Analytics?", "Präskriptive Analytics empfiehlt eine Entscheidung, prädiktive Analytics liefert nur eine Vorhersage.", ["Präskriptive Analytics beschreibt die Vergangenheit, prädiktive Analytics die Gegenwart.", "Präskriptive Analytics kommt ohne Daten aus, prädiktive Analytics nicht."],
     "Prädiktiv: Was wird passieren? Präskriptiv: Was soll getan werden? Optimierungsmodelle gehören zur präskriptiven Analytics.")
k.wf(5, 1, "Der zulässige Bereich eines linearen Optimierungsproblems ist immer beschränkt.", False, r"Er kann unbeschränkt sein, z. B. wenn nur Nebenbedingungen vom Typ $\ge$ vorkommen. Bei einer Minimierung kann es trotzdem ein Optimum geben.")

# ================= Klausur 6 und 7: Aufgabentypen, die in den Altklausuren oft kamen und in 1 bis 5 fehlen =================
# (Matrixgleichung, 3x3-Inverse, 4x4-Determinante, freie Variable, beta-Gewichte ausrechnen, quadrierter Fehler, Parameter im Tableau,
#  Transportproblem, Fixkosten, Materialverflechtung, Bereich für c, unbeschränkt, Solver-Fehler, Sensitivitätsbericht)
k = K[5]
A, B = Matrix([[2,1,0],[1,0,3],[1,2,1]]), Matrix([[1,0,1],[0,1,2],[1,1,4]])
C = A - 2*B.T
k.zahl(1, 1, rf"Gegeben sind $A={pm(A.tolist())}$ und $B={pm(B.tolist())}$. Berechnen Sie das Element $c_{{23}}$ der Matrix $C=A-2\cdot B^T$.", int(C[1,2]),
       rf"$B^T={pm(B.T.tolist())}$. Also $c_{{23}}=3-2\cdot1=1$. Gesamt: $C={pm(C.tolist())}$. Häufiger Fehler: das Transponieren vergessen, dann käme $3-2\cdot2=-1$ heraus.")
Bi = B.inv(); assert B.det() == 1 and B*Bi == Matrix.eye(3)
fal = [Bi.T, -Bi, Matrix(3, 3, lambda i, j: abs(Bi[i,j]))]
k.mc(1, 3, rf"Gegeben ist $B={pm(B.tolist())}$. Berechnen Sie die Inverse $B^{{-1}}$. (Sie existiert.)", f"${pm(Bi.tolist())}$", [f"${pm(m.tolist())}$" for m in fal],
     rf"$(B|E)$ mit Gauß-Jordan umformen: $III-I$ ergibt $(0;1;3\mid-1;0;1)$, dann $III-II$ ergibt $(0;0;1\mid-1;-1;1)$. Jetzt nach oben: $II-2\cdot III$ und $I-III$. Rechts steht $B^{{-1}}={pm(Bi.tolist())}$. Probe: $B\cdot B^{{-1}}=E$.")
A2, B2, C2 = Matrix([[2,1],[5,3]]), Matrix([[1,1],[2,1]]), Matrix([[4,3],[9,8]])
X = A2.inv()*(C2-B2); assert A2*X + B2 == C2
k.mc(1, 2, rf"Gegeben sind $A={pm(A2.tolist())}$, $B={pm(B2.tolist())}$ und $C={pm(C2.tolist())}$. Bestimmen Sie die Matrix $X$ mit $A\cdot X+B=C$.", f"${pm(X.tolist())}$",
     [f"${pm(m.tolist())}$" for m in ((C2-B2)*A2.inv(), A2.inv()*(C2+B2), A2.inv()*C2-B2)],
     rf"Umstellen: $A\cdot X=C-B$, dann von links mit $A^{{-1}}$ multiplizieren: $X=A^{{-1}}(C-B)={pm(A2.inv().tolist())}\cdot{pm((C2-B2).tolist())}={pm(X.tolist())}$. Die Seite ist wichtig: $(C-B)A^{{-1}}$ ist etwas anderes.")
D = Matrix([[1,2,1,0],[2,5,3,1],[0,1,4,2],[1,2,1,3]]); assert D.det() == 9
k.zahl(1, 2, rf"Berechnen Sie die Determinante von $D={pm(D.tolist())}$.", 9,
       r"Mit Zeilenumformungen auf Dreiecksform bringen (Vielfache einer anderen Zeile addieren ändert die Determinante nicht): $II-2\cdot I=(0;1;1;1)$, $IV-I=(0;0;0;3)$, $III-II_{neu}=(0;0;3;1)$. Produkt der Diagonale: $1\cdot1\cdot3\cdot3=9$.")
k.wf(1, 1, r"Für zwei Matrizen $A$ und $B$ gleicher Größe gilt immer $A\le B$ oder $B\le A$.", False, r"Verglichen wird Eintrag für Eintrag. Ist ein Eintrag von $A$ größer und ein anderer kleiner als in $B$, gibt es keine Relation.")
M = Matrix([[1,0,1,3],[2,1,3,8],[3,1,4,11]]); t = symbols("t")
assert M[:, :3].rank() == 2 == M.rank() and all((M[:, :3]*Matrix([3-t,2-t,t]) - M[:, 3]).expand()[i] == 0 for i in range(3))
k.mc(2, 3, r"Gegeben ist das LGS $x_1+x_3=3$, $2x_1+x_2+3x_3=8$, $3x_1+x_2+4x_3=11$. Bestimmen Sie die Lösungsmenge. Wählen Sie $x_3$ als freie Variable.", r"$x_1=3-x_3,\ x_2=2-x_3,\ x_3\in\mathbb{R}$",
     [r"$x_1=3+x_3,\ x_2=2+x_3,\ x_3\in\mathbb{R}$", r"$x_1=3-x_3,\ x_2=8-3x_3,\ x_3\in\mathbb{R}$", r"Das LGS hat keine Lösung."],
     r"$II-2\cdot I$: $x_2+x_3=2$. $III-3\cdot I$: $x_2+x_3=2$, also dieselbe Gleichung noch einmal (Nullzeile). Es bleiben 2 Gleichungen für 3 Unbekannte: $x_1=3-x_3$ und $x_2=2-x_3$. Probe mit $x_3=0$: $(3;2;0)$ erfüllt alle drei Gleichungen.")
Xr, yr = Matrix([[1,0],[1,1],[1,2]]), Matrix([1,2,6]); be = (Xr.T*Xr).inv()*Xr.T*yr; assert list(be) == [Rational(1,2), Rational(5,2)]
k.zahl(2, 2, r"Zu den Beobachtungen $(x;y)$: $(0;1)$, $(1;2)$, $(2;6)$ wird eine Regressionsgerade $\hat y=\beta_0+\beta_1x$ bestimmt. Es ist $X^TX=\begin{pmatrix}3&3\\3&5\end{pmatrix}$ und $X^Ty=\begin{pmatrix}9\\14\end{pmatrix}$. Berechnen Sie $\beta_1$.", Fr(5,2),
       r"$\beta^*=(X^TX)^{-1}X^Ty$ mit $\det(X^TX)=15-9=6$ und $(X^TX)^{-1}=\frac16\begin{pmatrix}5&-3\\-3&3\end{pmatrix}$. $\beta_1=\frac16(-3\cdot9+3\cdot14)=\frac{15}6=2{,}5$ (und $\beta_0=\frac16(45-42)=0{,}5$).")
k.zahl(2, 1, r"Eine Regressionsgerade lautet $\hat y=0{,}5+2{,}5x$. Mit welchem Wert geht die Beobachtung $(1;2)$ in die Summe der quadrierten Fehler ein?", 1,
       r"Vorhersage: $\hat y=0{,}5+2{,}5\cdot1=3$. Fehler: $2-3=-1$, quadriert $1$.")
a_ = symbols("a"); assert solve(Matrix([[1,2],[2,a_]]).det(), a_) == [4] and Matrix([[1,2,3],[2,4,7]]).rank() == 2
k.zahl(2, 2, r"Für welchen Wert von $a$ hat das LGS $x_1+2x_2=3$, $2x_1+ax_2=7$ keine Lösung?", 4,
       r"$II-2\cdot I$: $(a-4)x_2=1$. Für $a=4$ steht dort $0=1$, ein Widerspruch. Für jedes andere $a$ gibt es genau eine Lösung.")
k.wf(2, 1, r"Ist $\det(A)=0$, dann hat das LGS $A\cdot x=b$ (mit quadratischer Matrix $A$) nie eine Lösung.", False, r"Es gibt dann keine eindeutige Lösung. Möglich sind keine Lösung oder unendlich viele, das hängt von $b$ ab.")
k.lp("max", (4,3), [(2,1,"<=",10),(1,2,"<=",11),(0,1,"<=",5)], [["I","III"],["II","III"],["II"]])
def param(k):
    k.zahl(4, 2, r"In der Spalte von $x_3$ stehen im Starttableau die Einträge $1$ (Zeile $s_1$, rechte Seite $8$) und $2$ (Zeile $s_2$, rechte Seite $b\ge0$). $x_3$ ist die Pivotspalte. Bis zu welchem Wert von $b$ kann die Zeile $s_2$ Pivotzeile sein?", 16,
           r"Quotienten: $8/1=8$ und $b/2$. Die Pivotzeile ist die mit dem kleinsten Quotienten: $\frac b2\le8$, also $b\le16$ (bei $b=16$ sind beide Zeilen möglich).")
k.simplex(["x_1","x_2","x_3","s_1","s_2"], [("s_1",[1,2,1,1,0,8]),("s_2",[1,1,2,0,1,10])], [-2,-3,-5,0,0,0], ("s_1","RS"), "optimal", param)
k.offen(5, 5, "Ein Händler beliefert aus zwei Lagern drei Filialen. In Lager 1 liegen 60 Paletten, in Lager 2 liegen 80 Paletten. Filiale 1 braucht mindestens 40, Filiale 2 mindestens 50 und Filiale 3 mindestens 30 Paletten. Die Transportkosten je Palette betragen von Lager 1 zu den Filialen 1, 2 und 3: 6 €, 4 € und 9 €, von Lager 2: 5 €, 7 € und 3 €. Die Kosten sollen minimal werden. Formulieren Sie das Optimierungsmodell (Entscheidungsvariablen, Zielfunktion, Nebenbedingungen). Sie müssen es nicht lösen.",
        r"Entscheidungsvariablen: $x_{ij}$ = Paletten von Lager $i$ ($i=1,2$) zu Filiale $j$ ($j=1,2,3$). Zielfunktion: $\min z=6x_{11}+4x_{12}+9x_{13}+5x_{21}+7x_{22}+3x_{23}$. Nebenbedingungen: Lager $x_{11}+x_{12}+x_{13}\le60$ und $x_{21}+x_{22}+x_{23}\le80$. Bedarf $x_{11}+x_{21}\ge40$, $x_{12}+x_{22}\ge50$, $x_{13}+x_{23}\ge30$. Dazu $x_{ij}\ge0$. Je 1 Punkt für Variablen (mit Beschreibung), Zielfunktion, Lager, Bedarf und Nichtnegativität.")
k.mc(5, 2, r"Lager 1 kostet zusätzlich 500 € Miete, aber nur, wenn es benutzt wird. In die Zielfunktion kommt dafür $+500y$ mit $y\in\{0,1\}$. Wie muss die Nebenbedingung für Lager 1 (Bestand 60) jetzt lauten?", r"$x_{11}+x_{12}+x_{13}\le60y$",
     [r"$x_{11}+x_{12}+x_{13}\le60+y$", r"$x_{11}+x_{12}+x_{13}\ge60y$", r"$y\cdot(x_{11}+x_{12}+x_{13})\le60$"],
     r"Bei $y=0$ steht rechts 0, dann darf nichts aus Lager 1 kommen. Bei $y=1$ gilt der normale Bestand 60. Die Variante $y\cdot(\dots)$ wäre nicht linear, weil zwei Variablen multipliziert werden.")
k.mc(5, 1, "Es sollen nur ganze Paletten transportiert werden. Was ändert sich am Modell?", r"Statt $x_{ij}\ge0$ gilt $x_{ij}\in\mathbb{N}_0$ (ganzzahlig).", [r"Statt $x_{ij}\ge0$ gilt $x_{ij}\in\{0,1\}$.", "Die Zielfunktion wird gerundet.", "Nichts, lineare Modelle liefern immer ganze Zahlen."],
     r"Nur der Wertebereich der Variablen ändert sich. $\{0,1\}$ wäre eine Ja/Nein-Entscheidung, dann käme höchstens eine Palette an.")
k.wf(5, 1, "Fordert man in einem Maximierungsproblem zusätzlich Ganzzahligkeit, kann der optimale Zielfunktionswert dadurch steigen.", False, "Es kommen weniger Lösungen infrage als vorher. Der beste Wert bleibt also gleich oder wird schlechter, nie besser.")

k = K[6]
Mz, N = Matrix([[2,1],[1,3]]), Matrix([[1,2],[3,1]]); R_ = Mz*N; best_ = Matrix([10,20]); bed = R_*best_
assert R_ == Matrix([[5,5],[10,5]]) and list(bed) == [150, 200]
mv = rf"Aus zwei Rohstoffen werden zwei Zwischenprodukte und daraus zwei Endprodukte hergestellt. Rohstoffe (Zeilen) je Zwischenprodukt (Spalten): $M={pm(Mz.tolist())}$. Zwischenprodukte (Zeilen) je Endprodukt (Spalten): $N={pm(N.tolist())}$. Es sollen 10 Stück von Endprodukt 1 und 20 Stück von Endprodukt 2 hergestellt werden."
k.zahl(1, 2, mv + " Wie viele Einheiten von Rohstoff 2 werden gebraucht?", 200,
       rf"Rohstoffe je Endprodukt: $M\cdot N={pm(R_.tolist())}$. Mal Auftrag $\begin{{pmatrix}}10\\20\end{{pmatrix}}$: ${pm(bed.tolist())}$. Von Rohstoff 2 braucht man also $10\cdot10+5\cdot20=200$ Einheiten.")
k.zahl(1, 2, mv + " Rohstoff 1 kostet 2 € und Rohstoff 2 kostet 1 € je Einheit. Endprodukt 1 wird für 60 € verkauft, Endprodukt 2 für 40 €. Wie hoch ist der Gewinn (Erlös minus Rohstoffkosten) in Euro?", 60*10+40*20-(2*150+200),
       r"Rohstoffbedarf: $150$ Einheiten Rohstoff 1 und $200$ Einheiten Rohstoff 2. Kosten: $2\cdot150+1\cdot200=500$. Erlös: $60\cdot10+40\cdot20=1400$. Gewinn: $1400-500=900$.")
assert (2*Matrix([[1,0,0],[0,3,0],[5,2,1]])).det() == 24
k.zahl(1, 2, r"$A$ ist eine $3\times3$-Matrix mit $\det(A)=3$. Berechnen Sie $\det(2\cdot A)$.", 24,
       r"Jede der drei Zeilen wird mit 2 multipliziert, und jede Zeile bringt den Faktor 2 in die Determinante: $\det(2A)=2^3\cdot3=24$. Häufiger Fehler: $2\cdot3=6$.")
A3, B3 = Matrix([[3,1],[5,4]]), Matrix([[1,2],[2,5]]); E2 = Matrix.eye(2); X = (A3-E2).inv()*B3; assert A3*X == B3 + X
k.mc(1, 2, rf"Gegeben sind $A={pm(A3.tolist())}$ und $B={pm(B3.tolist())}$. Bestimmen Sie die Matrix $X$ mit $A\cdot X=B+X$.", f"${pm(X.tolist())}$",
     [f"${pm(m.tolist())}$" for m in (B3*(A3-E2).inv(), (A3-E2).inv(), (A3-E2)*B3)],
     rf"$A\cdot X-X=B$, also $(A-E)\cdot X=B$ und $X=(A-E)^{{-1}}\cdot B$. $A-E={pm((A3-E2).tolist())}$ hat die Determinante $1$ und die Inverse ${pm((A3-E2).inv().tolist())}$. $X={pm(X.tolist())}$. Beim Ausklammern wird aus $X$ die Einheitsmatrix $E$, nicht die Zahl 1.")
k.wf(1, 1, r"Für jede invertierbare Matrix $A$ gilt $(A^T)^{-1}=(A^{-1})^T$.", True, "Transponieren und Invertieren darf man vertauschen.")
P = Matrix([[1,2,3],[2,5,a_],[1,3,4]]); assert solve(P.det(), a_) == [7] and P.subs(a_, 7).rank() == 2
k.zahl(2, 3, r"Gegeben ist $A=\begin{pmatrix}1&2&3\\2&5&a\\1&3&4\end{pmatrix}$. Für welchen Wert von $a$ hat $A$ nur den Rang 2?", 7,
       r"$II-2\cdot I=(0;1;a-6)$ und $III-I=(0;1;1)$. Der Rang ist nur 2, wenn diese beiden Zeilen gleich sind: $a-6=1$, also $a=7$. Für jedes andere $a$ ist der Rang 3.")
k.lgs([[1,2,0,1,3],[0,0,1,2,4],[0,0,0,0,0]], "Die Nullzeile fällt weg, es bleiben 2 Gleichungen für 4 Unbekannte. Zwei Variablen sind frei wählbar, zum Beispiel $x_2$ und $x_4$.")
k.zahl(2, 2, r"Eine Regression mit zwei erklärenden Größen ergibt $\hat y=4+1{,}5x_1-2x_2$. Mit welchem Wert geht die Beobachtung $x_1=6$, $x_2=3$, $y=10$ in die Summe der quadrierten Fehler ein?", 9,
       r"Vorhersage: $\hat y=4+1{,}5\cdot6-2\cdot3=7$. Fehler: $10-7=3$, quadriert $9$.")
k.wf(2, 1, r"Ein homogenes LGS $A\cdot x=0$ hat immer mindestens eine Lösung.", True, r"$x=0$ löst das System immer. Hat $A$ nicht den vollen Spaltenrang, gibt es sogar unendlich viele Lösungen.")
k.wf(2, 1, r"Die Matrix $X^TX$ aus der Regressionsformel ist immer quadratisch.", True, r"$X$ hat $n$ Zeilen und $m$ Spalten, also ist $X^TX$ eine $m\times m$-Matrix. Deshalb kann man sie (bei vollem Spaltenrang) invertieren, $X$ selbst meist nicht.")
def bereich(problem, ecken, o, best, bindend):
    assert (int(o[0]), int(o[1])) == (3, 4) and bindend == ["I", "II"]
    for c, drin in ((Fr(19,10), False), (2, True), (3, True), (4, True), (Fr(41,10), False)):
        assert (max(c*p[0] + 2*p[1] for p in ecken) == c*3 + 8) == drin
    k.mc(3, 2, rf"Zum selben Problem ({problem}): Die Zielfunktion wird zu $z=c\cdot x_1+2x_2$ geändert. Für welche Werte von $c$ bleibt die Ecke $(3;4)$ optimal?", r"$2\le c\le4$", [r"$1\le c\le2$", r"$c\ge2$", r"$0\le c\le4$"],
         r"Die Ecke $(3;4)$ liegt auf (I) und (II). Sie bleibt optimal, solange die Zielfunktionsgerade nicht flacher als (I) und nicht steiler als (II) ist. Verhältnis der Koeffizienten: bei (I) $\frac11=1$, bei (II) $\frac21=2$, bei der Zielfunktion $\frac c2$. Also $1\le\frac c2\le2$ und damit $2\le c\le4$. An den Grenzen gibt es unendlich viele Lösungen.")
k.lp("max", (3,2), [(1,1,"<=",7),(2,1,"<=",10),(0,1,"<=",6)], [], bereich)
def unbeschraenkt(k):
    k.mc(4, 2, "In einem Simplextableau (Maximierung) steht in der Zielfunktionszeile bei $x_2$ der Wert $-3$. In der Spalte von $x_2$ stehen darüber die Einträge $-1$, $0$ und $-2$. Was bedeutet das?", "Das Problem ist unbeschränkt, der Zielfunktionswert kann beliebig groß werden.",
         ["Die optimale Lösung ist erreicht.", "Es gibt keine zulässige Lösung.", "Es gibt unendlich viele optimale Lösungen mit gleichem Zielfunktionswert."],
         "Der negative Wert sagt: Mehr von $x_2$ verbessert den Zielfunktionswert. Weil in der Spalte kein positiver Eintrag steht, begrenzt keine Nebenbedingung $x_2$, es gibt keine Pivotzeile. Unendlich viele Lösungen erkennt man dagegen im optimalen Tableau an einer 0 in der Zielfunktionszeile bei einer Nichtbasisvariablen.")
k.simplex(["x_1","x_2","s_1","s_2","s_3"], [("s_1",[2,1,1,0,0,12]),("s_2",[1,2,0,1,0,9]),("s_3",[1,0,0,0,1,7])], [-4,-3,0,0,0,0], ("s_2","x_2"), "basis", unbeschraenkt)
k.offen(5, 5, "Ein Hersteller mischt 100 kg Müsli aus Haferflocken, Nüssen und Trockenfrüchten. Ein kg kostet 2 € (Haferflocken), 9 € (Nüsse) und 6 € (Trockenfrüchte). Der Eiweißanteil beträgt 12 %, 20 % und 3 %, der Zuckeranteil 1 %, 4 % und 60 %. Die Mischung soll mindestens 12 kg Eiweiß und höchstens 15 kg Zucker enthalten. Es sollen mindestens halb so viele Nüsse wie Trockenfrüchte enthalten sein. Die Kosten sollen minimal werden. Formulieren Sie das Optimierungsmodell (Entscheidungsvariablen, Zielfunktion, Nebenbedingungen). Sie müssen es nicht lösen.",
        r"Entscheidungsvariablen: $x_1,x_2,x_3$ = kg Haferflocken, Nüsse, Trockenfrüchte. Zielfunktion: $\min z=2x_1+9x_2+6x_3$. Nebenbedingungen: (I) Menge $x_1+x_2+x_3=100$, (II) Eiweiß $0{,}12x_1+0{,}2x_2+0{,}03x_3\ge12$, (III) Zucker $0{,}01x_1+0{,}04x_2+0{,}6x_3\le15$, (IV) $x_2\ge0{,}5x_3$, dazu $x_1,x_2,x_3\ge0$. Je 1 Punkt für Variablen mit Nichtnegativität, Zielfunktion, (I), (II) und (III) zusammen, (IV).")
k.mc(5, 2, r"Das Modell $\max z=5x_1+4x_2$ mit $2x_1+x_2\le100$ (I), $x_1+3x_2\le150$ (II) und $x_1,x_2\ge0$ wurde in den Excel-Solver eingegeben. In B2:C2 stehen die Variablen, in D5 und D6 die linken Seiten von (I) und (II), in E5 und E6 die rechten. Einstellungen: Ziel „Max“, Variablenzellen B2:C2, Nebenbedingungen D5 <= E5 und D6 >= E6, Haken bei „Nicht eingeschränkte Variablen als nicht-negativ festlegen“, Methode Simplex-LP. Wo steckt der Fehler?", "Bei Nebenbedingung (II) ist das Zeichen falsch, es muss D6 <= E6 heißen.",
     ["Das Ziel muss auf „Min“ stehen.", "Der Haken bei den nicht-negativen Variablen muss weg.", "Statt Simplex-LP muss eine nichtlineare Methode gewählt werden."],
     r"Im Modell ist (II) eine $\le$-Bedingung, im Solver steht $\ge$. Ziel, Variablenzellen, Nichtnegativität und Methode passen (das Modell ist linear).")
k.mc(5, 1, "Im Sensitivitätsbericht hat $x_1$ den Zielfunktionskoeffizienten 5 und eine zulässige Erhöhung von 3. Der Koeffizient steigt auf 7. Was passiert?", "Die optimalen Werte der Variablen bleiben gleich, der Zielfunktionswert steigt (wenn $x_1>0$).",
     ["Die optimale Lösung ändert sich auf jeden Fall.", "Weder die Lösung noch der Zielfunktionswert ändern sich.", "Das Problem wird unzulässig."],
     r"Die Erhöhung um 2 liegt im zulässigen Bereich ($2\le3$), also bleibt dieselbe Ecke optimal. Jede Einheit $x_1$ bringt aber jetzt 7 statt 5.")
k.wf(5, 1, "Liegt die Zielfunktionsgerade parallel zu einer im Optimum bindenden Nebenbedingung, kann es unendlich viele optimale Lösungen geben.", True, "Dann ist oft eine ganze Kante des zulässigen Bereichs optimal, alle Punkte darauf haben denselben Zielfunktionswert.")

schreiben(K)
