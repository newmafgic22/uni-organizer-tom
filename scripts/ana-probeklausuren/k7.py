# Nr. 7: dieselben Aufgabentypen wie in der echten Klausur vom 17.12.2026, mit neuen Zahlen und Funktionen.
from basis import *
Q("O:Globale Extrema", r"Betrachten Sie eine stetige Funktion $f(x)$ auf einem Intervall $[a,b]$. Welche Aussage ist FALSCH?",
  r"Jedes lokale Minimum ist auch ein globales Minimum.", [r"$f$ nimmt auf $[a,b]$ ein globales Maximum an.", r"Ein globales Extremum kann an einem Randpunkt liegen.", r"Jedes globale Minimum ist auch ein lokales Minimum."],
  r"Ein lokales Minimum ist nur in seiner Umgebung am kleinsten, an anderer Stelle kann $f$ noch kleiner sein. Das globale Maximum gibt es nach Weierstraß (stetig auf kompakter Menge), und es darf am Rand liegen.")
Q("M:Offene und kompakte Mengen", r"Die Menge $A=(-3,4]$ ist",
  r"weder offen noch geschlossen, aber beschränkt.", [r"offen und beschränkt.", r"geschlossen und beschränkt.", r"weder offen noch geschlossen und unbeschränkt."],
  r"Der Randpunkt $4$ gehört dazu, also ist $A$ nicht offen. Der Randpunkt $-3$ fehlt, also ist $A$ nicht geschlossen. Alle Werte liegen zwischen $-3$ und $4$: beschränkt.")
Q("M:Randpunkte", r"Bestimmen Sie die Randpunkte der Menge $A=(-\infty,1]\cup(4,6)\cup(6,\infty)$.",
  r"$\{1,4,6\}$", [r"$\{1,4\}$", r"$\{1,6\}$", r"$\{4,6\}$"],
  r"Bei $1$ und $4$ beginnt die Lücke $(1,4]$, dort liegen links und rechts Punkte innerhalb und außerhalb. Auch $6$ ist Randpunkt: Die Stelle selbst fehlt in $A$, direkt daneben liegt $A$.")
err = sqrt(Rational(3,2)) - (1 + Rational(1,4))
Q("H:Taylor-Approximation", r"Sie berechnen $\sqrt{1{,}5}$ ohne Taschenrechner mit der linearen Approximation von $f(x)=\sqrt x$ um die Stelle $x_0=1$. Der Betrag des Approximationsfehlers ist dann",
  r"kleiner als $\frac1{10}$, aber größer als $\frac1{100}$.", [r"kleiner als $1$, aber größer als $\frac1{10}$.", r"kleiner als $\frac1{100}$, aber größer als $\frac1{1000}$.", r"größer als $1$."],
  r"$f'(x)=\frac1{2\sqrt x}$, also $\sqrt{1{,}5}\approx1+\frac12\cdot0{,}5=1{,}25$. Den Fehler schätzt das nächste Taylor-Glied: $\frac12|f''(1)|\cdot0{,}5^2=\frac12\cdot\frac14\cdot0{,}25\approx0{,}031$ (genau sind es etwa $0{,}025$).",
  bool(Rational(1,100) < abs(err)), bool(abs(err) < Rational(1,10)), abs(N(abs(err)) - 0.0253) < 0.0002)
p = symbols("p", positive=True)
Q("O:Kritische Punkte", r"Die Anzahl der kritischen Punkte der Funktion $f(x)=\ln(x)-x^2$ mit maximalem Definitionsbereich ist gleich",
  r"$1$", [r"$0$", r"$2$", r"$3$"],
  r"$f'(x)=\frac1x-2x=0$ ergibt $x^2=\frac12$, also $x=\pm\frac1{\sqrt2}$. Der Definitionsbereich ist aber $x>0$, es bleibt nur $x=\frac1{\sqrt2}$.",
  solve(diff(log(p) - p**2, p), p) == [sqrt(2)/2])
s_ = solve([y - 3*lam, x - 5*lam, 3*x + 5*y - 60], [x, y, lam], dict=True)
Q("N:Lagrange", r"Bestimmen Sie den Wert von $\lambda$ am (existenten) globalen Maximum der Funktion $f(x,y)=xy$ unter der Nebenbedingung $3x+5y=60$ mit der Methode der Lagrange-Multiplikatoren.",
  r"$2$", [r"$4$", r"$\frac{15}2$", r"$\frac12$"],
  r"$L=xy-\lambda(3x+5y-60)$. Aus $y=3\lambda$ und $x=5\lambda$ folgt in der Nebenbedingung $15\lambda+15\lambda=60$, also $\lambda=2$ (mit $x=10$, $y=6$).",
  s_[0][lam] == 2, s_[0][x] == 10)
Q("G:Ableitung als Grenzwert", r"Bestimmen Sie den Grenzwert $\lim_{x\to a}\frac{e^{2x}-e^{2a}}{x-a}$.",
  r"$2e^{2a}$", [r"$e^{2a}$", r"$0$", r"Der Grenzwert existiert nicht."],
  r"Das ist der Differenzenquotient von $g(x)=e^{2x}$ an der Stelle $a$. Der Grenzwert ist die Ableitung $g'(a)=2e^{2a}$ (Kettenregel).",
  eq(limit((exp(2*x)-exp(2*a))/(x-a), x, a), 2*exp(2*a)))
Q("H:Totale Ableitung", r"Gegeben sei die Funktion $f(x,y)=x^2y$ mit $x(t)=3t$ und $y(t)=t^2$. Dann ist die totale Ableitung $\frac{df}{dt}$ gleich",
  r"$6xy+2x^2t$", [r"$2xy+x^2$", r"$6xy+x^2$", r"$2xy+2x^2t$"],
  r"Kettenregel: $\frac{df}{dt}=f_x\cdot x'(t)+f_y\cdot y'(t)=2xy\cdot3+x^2\cdot2t$. Probe: $f=9t^4$, $f'=36t^3$ und $6\cdot3t\cdot t^2+2\cdot9t^2\cdot t=36t^3$.",
  eq(diff((3*t)**2*t**2, t), 6*3*t*t**2 + 2*(3*t)**2*t))
A = Matrix([[4,2],[1,3]])
Q("H:Determinante", r"$A$ ist eine $2\times2$-Matrix mit $\det(A)=5$. Beide Zeilen von $A$ werden mit $3$ multipliziert. Die Determinante der neuen Matrix ist",
  r"$45$", [r"$15$", r"$5$", r"$30$"],
  r"Jede Zeile, die mit $3$ multipliziert wird, bringt den Faktor $3$ in die Determinante. Zwei Zeilen ergeben $3\cdot3\cdot5=45$.",
  (3*A).det() == 9*A.det())
Q("G:Grenzwert", r"Sei $a\neq0$. Bestimmen Sie den Grenzwert $\lim_{x\to a}\frac{x-a}{x^2-a^2}$.",
  r"$\frac1{2a}$", [r"$2a$", r"$0$", r"Der Grenzwert existiert nicht."],
  r"Dritte binomische Formel im Nenner: $\frac{x-a}{(x-a)(x+a)}=\frac1{x+a}\to\frac1{2a}$. Es ist der Kehrwert der Ableitung von $x^2$ an der Stelle $a$.",
  eq(limit((x-a)/(x**2-a**2), x, a), 1/(2*a)))
Q("M:Injektiv und surjektiv", r"Gegeben sei die Funktion $f(x)=(x-1)^2-4$. Für welchen Definitionsbereich $D$ und Wertebereich $W$ ist die Funktion bijektiv?",
  r"$D=[1,\infty)$ und $W=[-4,\infty)$", [r"$D=[0,\infty)$ und $W=[-4,\infty)$", r"$D=[1,\infty)$ und $W=\mathbb{R}$", r"$D=\mathbb{R}$ und $W=[-4,\infty)$"],
  r"Der Scheitel liegt bei $x=1$ mit $f(1)=-4$. Injektiv ist $f$ rechts vom Scheitel, auf $[0,\infty)$ gilt dagegen $f(0)=f(2)=-3$. Surjektiv ist $f$ nur mit $W=[-4,\infty)$, kleinere Werte kommen nicht vor.")
Q("M:Konvexe Mengen", r"Betrachten Sie die Menge $M=\{(x,y)\in\mathbb{R}^2: y>x^2\}$. Welche der folgenden Aussagen ist WAHR?",
  r"$M$ ist eine konvexe Menge.", [r"$M$ ist eine geschlossene Menge.", r"$M$ ist eine kompakte Menge.", r"$f(x)=x^2$ ist eine konkave Funktion."],
  r"$M$ liegt oberhalb der konvexen Funktion $x^2$, und die Menge über einer konvexen Funktion ist konvex. Wegen $>$ fehlt der Rand, $M$ ist also offen und nicht geschlossen, außerdem unbeschränkt.")
A = Matrix([[-3,1,0],[1,-2,1],[0,1,-4]])
Q("H:Definitheit", r"Gegeben ist die Matrix $A=\begin{pmatrix}-3&1&0\\1&-2&1\\0&1&-4\end{pmatrix}$. Welche Aussage über die Definitheit der Matrix ist WAHR?",
  r"Die Matrix ist negativ definit.", [r"Die Matrix ist positiv definit.", r"Die Matrix ist indefinit.", r"Die Matrix ist positiv und negativ definit."],
  r"Führende Hauptminoren: $D_1=-3$, $D_2=6-1=5$, $D_3=-3(8-1)-1\cdot(-4-0)=-21+4=-17$. Die Vorzeichen wechseln und beginnen mit minus ($-,+,-$): negativ definit.",
  A.is_negative_definite, A.det() == -17, A[:2,:2].det() == 5)
F = x**2 + x*y + y**2 - 7; P = {x:1, y:2}
Q("H:Implizite Ableitung", r"Gegeben sei die Höhenlinie $x^2+xy+y^2=7$. Bestimmen Sie die Steigung der Tangente am Punkt $(1,2)$.",
  r"$-\frac45$", [r"$\frac45$", r"$-\frac54$", r"$-1$"],
  r"$\frac{dy}{dx}=-\frac{F_x}{F_y}=-\frac{2x+y}{x+2y}$. Im Punkt $(1,2)$: $-\frac{2+2}{1+4}=-\frac45$. Die Tangente ist $y=2-\frac45(x-1)$.",
  F.subs(P) == 0, (-diff(F,x)/diff(F,y)).subs(P) == Rational(-4,5))
import itertools
w = list(itertools.product([True, False], repeat=2))
Q("L:Verneinung einer Implikation", r"Welche Aussage ist logisch äquivalent zu $\neg(A\Rightarrow B)$?",
  r"$A\land\neg B$", [r"$\neg A\Rightarrow\neg B$", r"$\neg A\land B$", r"$\neg A\lor B$"],
  r"$A\Rightarrow B$ ist nur dann falsch, wenn $A$ wahr und $B$ falsch ist. Genau das sagt $A\land\neg B$. $\neg A\lor B$ ist äquivalent zur Implikation selbst.",
  all((not ((not u) or v)) == (u and not v) for u, v in w))
f = x**2*y + 2*y
Q("H:Gradient", r"Gegeben sei die Funktion $f(x,y)=x^2y+2y$. Der Gradientvektor im Punkt $(1,2)$ hat die Norm",
  r"$5$", [r"$\sqrt7$", r"$7$", r"$25$"],
  r"$\nabla f=(2xy,\;x^2+2)$, im Punkt $(1,2)$ also $(4,3)$. Norm: $\sqrt{4^2+3^2}=\sqrt{25}=5$.",
  sqrt(diff(f,x)**2+diff(f,y)**2).subs(P) == 5)
Q("G:Satz von Weierstraß", r"Bei welcher der folgenden Funktionen ist der Satz von Weierstraß anwendbar?",
  r"$f(x)=\sqrt x,\; x\in[0,9]$", [r"$f(x)=\frac1x,\; x\in[-1,1]\setminus\{0\}$", r"$f(x)=x^3,\; x\in(0,2]$", r"$f(x)=e^{-x},\; x\in[0,\infty)$"],
  r"Weierstraß braucht eine stetige Funktion auf einer kompakten Menge. $\sqrt x$ ist auf $[0,9]$ stetig, und $[0,9]$ ist geschlossen und beschränkt. $[-1,1]\setminus\{0\}$ und $(0,2]$ sind nicht geschlossen, $[0,\infty)$ ist nicht beschränkt.")
Q("G:Differenzierbarkeit", r"Gegeben sei die Funktion $f(x)=\begin{cases}x^2,&x<2\\4x-4,&x\ge2\end{cases}$. Welche Aussage über $x_0=2$ ist WAHR?",
  r"$f$ ist stetig und differenzierbar.", [r"$f$ ist stetig, aber nicht differenzierbar.", r"$f$ ist differenzierbar, aber nicht stetig.", r"$f$ ist weder stetig noch differenzierbar."],
  r"Beide Stücke haben bei $x=2$ den Wert $4$ (stetig) und die Steigung $2\cdot2=4$ bzw. $4$ (kein Knick). Also ist $f$ dort differenzierbar.",
  (x**2).subs(x,2) == (4*x-4).subs(x,2), diff(x**2,x).subs(x,2) == 4)
c = symbols("c")
Q("G:Stetigkeit", r"Für welches $c$ ist $f(x)=\begin{cases}cx+3,&x\le1\\x^2-2c,&x>1\end{cases}$ an der Stelle $x=1$ stetig?",
  r"$-\frac23$", [r"$\frac23$", r"$-2$", r"$\frac43$"],
  r"Beide Stücke müssen bei $x=1$ gleich sein: $c+3=1-2c$, also $3c=-2$ und $c=-\frac23$.",
  solve(c+3-(1-2*c), c) == [Rational(-2,3)])
Q("M:Konvexe Mengen", r"Welche der folgenden Mengen reeller Zahlen ist konvex?",
  r"$(1,4]\cup(4,8)$", [r"$(1,4)\cup(4,8)$", r"$[1,3]\cup[5,8]$", r"$\mathbb{R}\setminus\{0\}$"],
  r"$(1,4]\cup(4,8)$ ist einfach das Intervall $(1,8)$, denn die $4$ gehört dazu. Bei den anderen Mengen fehlt mindestens ein Punkt zwischen zwei Punkten der Menge.")
Q("G:Differenzierbarkeit", r"Welche der folgenden Funktionen ist auf ganz $\mathbb{R}$ differenzierbar?",
  r"$f(x)=x\cdot|x|$", [r"$f(x)=|x+2|$", r"$f(x)=\sqrt{|x|}$", r"$f(x)=|x|-3$"],
  r"$x\cdot|x|$ ist $x^2$ für $x\ge0$ und $-x^2$ für $x<0$. Bei $x=0$ ist die Steigung von beiden Seiten $0$, es gibt keinen Knick. $|x+2|$ und $|x|-3$ haben einen Knick, $\sqrt{|x|}$ hat bei $0$ eine unendlich steile Spitze.",
  limit(x*Abs(x)/x, x, 0) == 0)
Q("O:Bedingung zweiter Ordnung", r"Sei $(x^*,y^*)$ eine stationäre Stelle einer zweimal stetig differenzierbaren Funktion. Welche Aussage ist WAHR?",
  r"Ist die Determinante der Hessematrix an $(x^*,y^*)$ negativ, so liegt ein Sattelpunkt vor.", [r"Ist die Determinante der Hessematrix null, so liegt ein Sattelpunkt vor.", r"Ist $f_{xx}(x^*,y^*)<0$, so liegt immer ein lokales Maximum vor.", r"Ist die Determinante der Hessematrix positiv, so liegt immer ein lokales Maximum vor."],
  r"Negative Determinante heißt: Die Hessematrix ist indefinit, also Sattelpunkt. Bei Determinante null ist alles möglich. $f_{xx}<0$ reicht nur zusammen mit positiver Determinante. Positive Determinante allein kann auch ein Minimum sein.")
f = x**2*y**3 + 4*x*y
Q("H:Partielle Ableitungen", r"Die Funktion $f:\mathbb{R}^2\to\mathbb{R}$ hat die partielle Ableitung $f_x(x,y)=2xy^3+4y$. Bestimmen Sie $f_{yx}(x,y)$ (die Funktion ist zweimal stetig differenzierbar).",
  r"$6xy^2+4$", [r"$2y^3$", r"$6xy^2$", r"$3x^2y^2+4x$"],
  r"Nach Schwarz ist $f_{yx}=f_{xy}$, also $f_x$ nach $y$ ableiten: $2x\cdot3y^2+4=6xy^2+4$. $2y^3$ wäre $f_{xx}$.",
  eq(diff(f,x), 2*x*y**3+4*y), eq(diff(f,y,x), 6*x*y**2+4))
Q("M:Kartesisches Produkt", r"Gegeben seien die Mengen $A=\{1,2\}$ und $B=\{a,b,c\}$. Wie viele Elemente hat $A\times B$, und welches ist eines davon?",
  r"$6$ Elemente, zum Beispiel $(2,c)$", [r"$6$ Elemente, zum Beispiel $(c,2)$", r"$5$ Elemente, zum Beispiel $(2,c)$", r"$5$ Elemente, zum Beispiel $(c,2)$"],
  r"$A\times B$ enthält alle Paare (Element aus $A$, Element aus $B$), das sind $2\cdot3=6$. $(c,2)$ liegt in $B\times A$.")
Q("O:Konvex und konkav", r"Gegeben seien $f$ und $g$ mit $f''(x)>0$ und $g''(x)<0$ für alle $x\in\mathbb{R}$. Welche Aussage ist WAHR?",
  r"$f(x)-g(x)$ ist streng konvex.", [r"$f(x)+g(x)$ ist stets streng konvex.", r"$f(x)\cdot g(x)$ ist stets streng konkav.", r"$-g(x)$ ist streng konkav."],
  r"$(f-g)''=f''-g''>0$, denn von etwas Positivem wird etwas Negatives abgezogen. Bei $f+g$ kommt es darauf an, welche zweite Ableitung überwiegt, für das Produkt gibt es keine Regel, und $-g$ ist streng konvex.")
schreiben(7)
