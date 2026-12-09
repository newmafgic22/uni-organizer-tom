from basis import *
f = exp(x)*y; P = {x:0,y:2}
Q("H:Tangentialebene", r"Gegeben sei die Funktion $f(x,y)=e^x\,y$. Bestimmen Sie die Tangentialebene im Punkt $(0,2)$.",
  r"$z=2x+y$", [r"$z=2x+y+2$", r"$z=x+2y$", r"$z=2x+y-2$"],
  r"$f(0,2)=2$, $f_x=e^xy=2$, $f_y=e^x=1$. Also $z=2+2(x-0)+1\cdot(y-2)=2x+y$.",
  eq(f.subs(P)+diff(f,x).subs(P)*x+diff(f,y).subs(P)*(y-2), 2*x+y))
Q("M:Konvexe Mengen", r"Welche der folgenden Mengen ist NICHT konvex?",
  r"$\{(x,y)\in\mathbb{R}^2: xy\ge1\}$", [r"$\{(x,y)\in\mathbb{R}^2: x+y\le1\}$", r"$\{(x,y)\in\mathbb{R}^2: x^2+y^2\le1\}$", r"$[0,\infty)$"],
  r"$xy\ge1$ besteht aus zwei getrennten Teilen (im 1. und im 3. Quadranten): Die Strecke von $(1,1)$ nach $(-1,-1)$ läuft durch $(0,0)$, das nicht dazugehört. Halbebene, Kreisscheibe und Intervall sind konvex.")
Q("G:Grenzwert", r"Bestimmen Sie $\lim_{x\to1}\frac{x^3-1}{x^2-1}$.",
  r"$\frac32$", [r"$1$", r"$0$", r"Der Grenzwert existiert nicht."],
  r"Faktorisieren: $\frac{(x-1)(x^2+x+1)}{(x-1)(x+1)}=\frac{x^2+x+1}{x+1}\to\frac32$.",
  limit((x**3-1)/(x**2-1), x, 1) == Rational(3,2))
Q("H:Lineare Approximation", r"Bestimmen Sie die lineare Approximation von $f(x)=\frac1x$ an der Stelle $x_0=2$.",
  r"$1-\frac14x$", [r"$\frac12-\frac14x$", r"$1+\frac14x$", r"$\frac12-\frac12x$"],
  r"$f(2)=\frac12$, $f'(x)=-\frac1{x^2}$, $f'(2)=-\frac14$. Also $f(x)\approx\frac12-\frac14(x-2)=1-\frac14x$.",
  eq(Rational(1,2)+diff(1/x,x).subs(x,2)*(x-2), 1-x/4))
Q("L:Notwendig und hinreichend", r"Für eine Funktion einer Variablen gilt: Differenzierbarkeit an der Stelle $x_0$ ist für die Stetigkeit an der Stelle $x_0$ …",
  r"hinreichend, aber nicht notwendig.", [r"notwendig, aber nicht hinreichend.", r"notwendig und hinreichend.", r"weder notwendig noch hinreichend."],
  r"Differenzierbar $\Rightarrow$ stetig, also ist Differenzierbarkeit hinreichend für Stetigkeit. Notwendig ist sie nicht: $|x|$ ist bei 0 stetig, aber nicht differenzierbar.")
A = Matrix([[1,2],[2,1]])
Q("H:Definitheit", r"Bestimmen Sie die Definitheit der Matrix $A=\begin{pmatrix}1&2\\2&1\end{pmatrix}$.",
  r"Indefinit", [r"Positiv definit", r"Negativ definit", r"Positiv semidefinit"],
  r"$D_1=1>0$, aber $D_2=1-4=-3<0$. Eine negative Determinante bei einer $2\times2$-Matrix bedeutet indefinit.",
  A.det() == -3, A.is_indefinite)
F = x**2*y + y**3 - 10
Q("H:Implizite Ableitung", r"Gegeben sei die Gleichung $x^2y+y^3=10$. Bestimmen Sie die Steigung $\frac{dy}{dx}$ im Punkt $(1,2)$.",
  r"$-\frac4{13}$", [r"$\frac4{13}$", r"$-\frac{13}4$", r"$-\frac47$"],
  r"$F_x=2xy=4$ und $F_y=x^2+3y^2=13$ im Punkt $(1,2)$. Also $\frac{dy}{dx}=-\frac{F_x}{F_y}=-\frac4{13}$.",
  F.subs({x:1,y:2}) == 0, (-diff(F,x)/diff(F,y)).subs({x:1,y:2}) == Rational(-4,13))
Q("M:Offene und geschlossene Mengen", r"Wir betrachten die Menge $A=\{(x,y)\in\mathbb{R}^2: x=2\}$. Welche Aussage ist WAHR?",
  r"$A$ ist geschlossen, aber nicht kompakt.", [r"$A$ ist kompakt.", r"$A$ ist offen.", r"$A$ ist beschränkt, aber nicht geschlossen."],
  r"$A$ ist eine senkrechte Gerade. Jeder ihrer Punkte ist Randpunkt und gehört zu $A$, also ist $A$ geschlossen. Die Gerade ist aber unbeschränkt und damit nicht kompakt.")
Q("G:Satz von Weierstraß", r"Betrachten Sie die Funktion $g(x)=\frac1x$ mit Definitionsbereich $[-2,-1]\cup[1,2]$. Welche Aussage ist WAHR?",
  r"$g$ besitzt ein globales Maximum bei $x=1$ und ein globales Minimum bei $x=-1$.", [r"$g$ ist nicht stetig, weil $g$ bei $x=0$ nicht definiert ist.", r"$g$ besitzt kein globales Maximum.", r"$g$ besitzt ein globales Maximum bei $x=2$ und ein globales Minimum bei $x=-2$."],
  r"$g$ ist auf dem ganzen Definitionsbereich stetig (0 gehört nicht dazu), und der Definitionsbereich ist kompakt. Nach Weierstraß existieren Maximum und Minimum: $g(1)=1$ ist der größte, $g(-1)=-1$ der kleinste Wert.",
  [1/Integer(v) for v in (-2,-1,1,2)] == [Rational(-1,2),-1,1,Rational(1,2)])
f = x**2*exp(y) + log(x*y)
Q("H:Partielle Ableitungen", r"Bestimmen Sie die gemischte partielle Ableitung $f_{xy}$ der Funktion $f(x,y)=x^2e^y+\ln(xy)$ (mit $x,y>0$).",
  r"$2xe^y$", [r"$2xe^y+\frac1{xy}$", r"$x^2e^y$", r"$2e^y$"],
  r"$f_x=2xe^y+\frac1x$ (denn $\ln(xy)=\ln x+\ln y$). Ableiten nach $y$: $f_{xy}=2xe^y$.",
  eq(diff(f,x,y), 2*x*exp(y)))
f = x**2 - 4*x + 1
Q("O:Globale Extrema", r"Bestimmen Sie die globalen Extrema der Funktion $f(x)=x^2-4x+1$ auf dem Intervall $[0,5]$.",
  r"Globales Maximum bei $x=5$, globales Minimum bei $x=2$.", [r"Globales Maximum bei $x=0$, globales Minimum bei $x=2$.", r"Globales Maximum bei $x=5$, globales Minimum bei $x=0$.", r"Globales Maximum bei $x=2$, globales Minimum bei $x=5$."],
  r"Kandidaten: stationäre Stelle $x=2$ ($f'(x)=2x-4$) und die Randpunkte. $f(0)=1$, $f(2)=-3$, $f(5)=6$.",
  [f.subs(x,v) for v in (0,2,5)] == [1,-3,6])
f = (3*x**2+1)**4
Q("H:Kettenregel", r"Bestimmen Sie die erste Ableitung der Funktion $f(x)=(3x^2+1)^4$.",
  r"$f'(x)=24x(3x^2+1)^3$", [r"$f'(x)=4(3x^2+1)^3$", r"$f'(x)=6x(3x^2+1)^3$", r"$f'(x)=24x(3x^2+1)^4$"],
  r"Äußere Ableitung $4(\dots)^3$ mal innere Ableitung $6x$: $f'(x)=24x(3x^2+1)^3$.",
  eq(diff(f,x), 24*x*(3*x**2+1)**3))
L = x**2 + y**2 - lam*(x+2*y-10)
sol = solve([diff(L,x),diff(L,y),x+2*y-10],[x,y,lam],dict=True)[0]
Q("N:Lagrange", r"Minimieren Sie $f(x,y)=x^2+y^2$ unter der Nebenbedingung $x+2y=10$. Wie groß ist der minimale Funktionswert?",
  r"$20$", [r"$25$", r"$10$", r"$50$"],
  r"Lagrange: $2x=\lambda$ und $2y=2\lambda$, also $y=2x$. Einsetzen: $x+4x=10$, $x=2$, $y=4$. Funktionswert: $4+16=20$.",
  sol[x] == 2, sol[y] == 4, (x**2+y**2).subs(sol) == 20)
A = Matrix([[3,0,0],[5,2,0],[1,4,-1]])
Q("H:Determinante", r"Betrachten Sie die Matrix $A=\begin{pmatrix}3&0&0\\5&2&0\\1&4&-1\end{pmatrix}$. Die Determinante von $A$ ist gleich",
  r"$-6$", [r"$6$", r"$4$", r"$0$"],
  r"$A$ ist eine untere Dreiecksmatrix, die Determinante ist das Produkt der Diagonale: $3\cdot2\cdot(-1)=-6$.",
  A.det() == -6)
Q("G:Ableitung als Grenzwert", r"Bestimmen Sie den Grenzwert $\lim_{x\to0}\frac{e^x-1}{x}$.",
  r"$1$", [r"$0$", r"$e$", r"Der Grenzwert existiert nicht."],
  r"Das ist der Differenzenquotient von $g(x)=e^x$ an der Stelle 0: $\frac{e^x-e^0}{x-0}\to g'(0)=e^0=1$.",
  limit((exp(x)-1)/x, x, 0) == 1)
Q("M:Wertemenge", r"Gegeben sei $f(x)=x^2+1$ mit Definitionsbereich $D=[-1,2]$. Die Wertemenge von $f$ ist",
  r"$[1,5]$", [r"$[2,5]$", r"$[1,2]$", r"$[0,5]$"],
  r"Der kleinste Wert liegt im Scheitel $x=0$: $f(0)=1$. Der größte am Rand: $f(2)=5$ (größer als $f(-1)=2$). Da $f$ stetig ist, werden alle Werte dazwischen angenommen.",
  [(x**2+1).subs(x,v) for v in (-1,0,2)] == [2,1,5])
Q("O:Konkavität und Optimierung", r"Sei $f$ eine differenzierbare, konkave Funktion auf $\mathbb{R}$ mit $f'(x_0)=0$. Dann ist $x_0$ …",
  r"ein globales Maximum.", [r"ein globales Minimum.", r"ein lokales, aber nicht unbedingt ein globales Maximum.", r"nicht unbedingt ein Extremum."],
  r"Bei einer konkaven Funktion ist jede stationäre Stelle ein globales Maximum. Die Bedingung erster Ordnung ist hier also nicht nur notwendig, sondern auch hinreichend.")
Q("H:Partielle Ableitungen", r"Wie viele partielle Ableitungen 3. Ordnung hat eine Funktion $f(x,y)$ von zwei Variablen (jede Reihenfolge einzeln gezählt)?",
  r"8", [r"3", r"4", r"6"],
  r"Bei jeder Ableitung gibt es 2 Möglichkeiten ($x$ oder $y$), bei drei Ableitungen also $2^3=8$. (Nach dem Satz von Young sind davon höchstens 4 verschieden.)")
Q("H:Homogenität", r"Untersuchen Sie die folgende Funktion auf Homogenität: $f(x,y)=x^2+y$.",
  r"Die Funktion ist nicht homogen.", [r"Die Funktion ist homogen vom Grad 2.", r"Die Funktion ist homogen vom Grad 1.", r"Die Funktion ist homogen vom Grad 3."],
  r"$f(tx,ty)=t^2x^2+ty$. Die beiden Summanden haben verschiedene Grade (2 und 1), es lässt sich keine gemeinsame Potenz $t^k$ ausklammern.")
Q("L:Äquivalenz", r"Die Äquivalenz $A\Leftrightarrow B$ ist genau dann wahr, wenn …",
  r"$A$ und $B$ denselben Wahrheitswert haben.", [r"$A$ und $B$ beide wahr sind.", r"mindestens eine der beiden Aussagen wahr ist.", r"$A$ falsch oder $B$ wahr ist."],
  r"$A\Leftrightarrow B$ bedeutet $A\Rightarrow B$ und $B\Rightarrow A$. Das ist wahr, wenn beide wahr oder beide falsch sind. „$A$ falsch oder $B$ wahr“ beschreibt nur die Implikation $A\Rightarrow B$.")
Q("G:Differenzierbarkeit", r"Gegeben sei die Funktion $f(x)=x\cdot|x|$. An der Stelle $x_0=0$ ist die Funktion …",
  r"differenzierbar mit $f'(0)=0$.", [r"stetig, aber nicht differenzierbar.", r"differenzierbar mit $f'(0)=1$.", r"nicht stetig."],
  r"$f(x)=x^2$ für $x\ge0$ und $f(x)=-x^2$ für $x<0$. Die Steigungen $2x$ und $-2x$ gehen von beiden Seiten gegen 0, es gibt keinen Knick: $f'(0)=0$.",
  limit((x*abs(x))/x, x, 0, "+") == 0, limit((x*abs(x))/x, x, 0, "-") == 0)
f = log(x) + y**2
Q("H:Gradient", r"Bestimmen Sie den Gradienten der Funktion $f(x,y)=\ln(x)+y^2$ im Punkt $(1,3)$.",
  r"$(1,\,6)$", [r"$(0,\,9)$", r"$(1,\,3)$", r"$(1,\,9)$"],
  r"$\nabla f=\left(\frac1x,\;2y\right)$, im Punkt $(1,3)$ also $(1,6)$.",
  [diff(f,v).subs({x:1,y:3}) for v in (x,y)] == [1,6])
f = -x**2 - y**2 + 2*x
Q("O:Extremum bestimmen", r"Wie groß ist der maximale Funktionswert der Funktion $f(x,y)=-x^2-y^2+2x$?",
  r"$1$", [r"$0$", r"$2$", r"Es gibt kein Maximum."],
  r"$f_x=-2x+2=0$ und $f_y=-2y=0$ ergeben $(1,0)$. Die Hesse-Matrix $\begin{pmatrix}-2&0\\0&-2\end{pmatrix}$ ist negativ definit, $f$ ist konkav, also ist das ein globales Maximum mit $f(1,0)=-1+2=1$.",
  solve([diff(f,x),diff(f,y)],[x,y]) == {x:1,y:0}, f.subs({x:1,y:0}) == 1, hessian(f,[x,y]).is_negative_definite)
Q("H:Taylor-Approximation", r"Bestimmen Sie die quadratische Approximation der Funktion $f(x)=\sqrt{1+x}$ um die Stelle $x_0=0$.",
  r"$1+\frac12x-\frac18x^2$", [r"$1+\frac12x-\frac14x^2$", r"$1+\frac12x+\frac18x^2$", r"$1+x-\frac18x^2$"],
  r"$f(0)=1$, $f'(0)=\frac12$, $f''(x)=-\frac14(1+x)^{-3/2}$, $f''(0)=-\frac14$. Also $f(x)\approx1+\frac12x+\frac12\cdot\left(-\frac14\right)x^2=1+\frac12x-\frac18x^2$.",
  series(sqrt(1+x),x,0,3).removeO() == 1+x/2-x**2/8)
Q("M:Kartesisches Produkt", r"Welches der folgenden Paare ist ein Element des kartesischen Produkts $[0,1]\times\{2,3\}$?",
  r"$(0{,}5;\,3)$", [r"$(3;\,0{,}5)$", r"$(0{,}5;\,2{,}5)$", r"$(2;\,3)$"],
  r"Die erste Komponente muss in $[0,1]$ liegen, die zweite muss $2$ oder $3$ sein. Das erfüllt nur $(0{,}5;\,3)$. Die Reihenfolge der Komponenten zählt.")
schreiben(4)
