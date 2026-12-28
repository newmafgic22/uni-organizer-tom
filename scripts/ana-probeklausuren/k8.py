# Nr. 8: häufige Aufgabentypen aus den Altklausuren HWS 2020 bis 2025, die in der echten Klausur 2026 nicht dran waren.
from basis import *
f = x**2*y + y**2; P = {x:2, y:1}
Q("H:Tangentialebene", r"Bestimmen Sie die Tangentialebene der Funktion $f(x,y)=x^2y+y^2$ im Punkt $(2,1)$.",
  r"$z=4x+6y-9$", [r"$z=4x+6y+5$", r"$z=4x+4y-7$", r"$z=6x+4y-11$"],
  r"$f(2,1)=5$, $f_x=2xy=4$, $f_y=x^2+2y=6$. Also $z=5+4(x-2)+6(y-1)=4x+6y-9$.",
  eq(f.subs(P)+diff(f,x).subs(P)*(x-2)+diff(f,y).subs(P)*(y-1), 4*x+6*y-9))
f = x*y + y**2; P = {x:3, y:2}
Q("H:Totales Differential", r"Schätzen Sie mit dem totalen Differential, um wie viel sich $f(x,y)=xy+y^2$ ändert, wenn man vom Punkt $(3,2)$ zu $(3{,}1;\,1{,}9)$ geht.",
  r"$-0{,}5$", [r"$0{,}5$", r"$0{,}9$", r"$-0{,}9$"],
  r"$df=f_x\,dx+f_y\,dy$ mit $f_x=y=2$ und $f_y=x+2y=7$. $df=2\cdot0{,}1+7\cdot(-0{,}1)=-0{,}5$.",
  diff(f,x).subs(P)*Rational(1,10) - diff(f,y).subs(P)*Rational(1,10) == Rational(-1,2))
p, q = symbols("p q", positive=True)
Q("H:Höhenlinie", r"Gegeben sei $f(x,y)=x^{\frac12}y^{\frac12}$. Welche Steigung hat die Höhenlinie im Punkt $(4,1)$?",
  r"$-\frac14$", [r"$-4$", r"$\frac14$", r"$-1$"],
  r"$\frac{dy}{dx}=-\frac{f_x}{f_y}=-\frac{\frac12x^{-1/2}y^{1/2}}{\frac12x^{1/2}y^{-1/2}}=-\frac yx=-\frac14$.",
  (-diff(sqrt(p*q),p)/diff(sqrt(p*q),q)).subs({p:4,q:1}) == Rational(-1,4))
f = x**3 - 3*x + y**2 - 4*y
H = hessian(f,[x,y])
Q("O:Stationäre Stellen", r"Welche stationären Stellen hat $f(x,y)=x^3-3x+y^2-4y$, und welcher Art sind sie?",
  r"$(1,2)$ ist ein lokales Minimum, $(-1,2)$ ein Sattelpunkt.", [r"$(1,2)$ ist ein lokales Minimum, $(-1,2)$ ein lokales Maximum.", r"$(1,2)$ ist ein Sattelpunkt, $(-1,2)$ ein lokales Minimum.", r"Nur $(1,2)$ ist stationär, es ist ein globales Minimum."],
  r"$f_x=3x^2-3=0$ ergibt $x=\pm1$, $f_y=2y-4=0$ ergibt $y=2$. Hessematrix $\begin{pmatrix}6x&0\\0&2\end{pmatrix}$: bei $x=1$ positiv definit (Minimum), bei $x=-1$ Determinante $-12<0$ (Sattelpunkt).",
  H.subs({x:1,y:2}).is_positive_definite, H.subs({x:-1,y:2}).det() == -12, len(solve([diff(f,x),diff(f,y)],[x,y])) == 2)
Q("O:Randextrema", r"Bestimmen Sie das globale Maximum von $f(x)=x^3-3x$ auf dem Intervall $[-2,3]$.",
  r"$18$ an der Stelle $x=3$", [r"$2$ an der Stelle $x=-1$", r"$-2$ an der Stelle $x=1$", r"Es gibt kein globales Maximum."],
  r"Kandidaten: $f'(x)=3x^2-3=0$ bei $x=\pm1$ und die Ränder. $f(-2)=-2$, $f(-1)=2$, $f(1)=-2$, $f(3)=18$. Das globale Maximum liegt am Rand.",
  max((x**3-3*x).subs(x,v) for v in (-2,-1,1,3)) == 18)
sol = solve([y - 2*lam*x, x - 2*lam*y, x**2 + y**2 - 18], [x,y,lam], dict=True)
Q("N:Lagrange", r"Bestimmen Sie das Maximum von $f(x,y)=xy$ unter der Nebenbedingung $x^2+y^2=18$.",
  r"$9$", [r"$18$", r"$3$", r"$-9$"],
  r"$y=2\lambda x$ und $x=2\lambda y$ ergeben $x^2=y^2$, mit der Nebenbedingung $x^2=9$. Bei $(3,3)$ und $(-3,-3)$ ist $f=9$ (Maximum), bei $(3,-3)$ und $(-3,3)$ ist $f=-9$ (Minimum).",
  max((x*y).subs(l) for l in sol) == 9, min((x*y).subs(l) for l in sol) == -9)
Q("N:Bedeutung von Lambda", r"Bei der Maximierung von $f(x,y)$ unter der Nebenbedingung $g(x,y)=c$ mit $c=100$ ergibt sich $f^*=250$ und $\lambda^*=3$. Welchen maximalen Wert erwarten Sie ungefähr für $c=102$?",
  r"$256$", [r"$253$", r"$250$", r"$244$"],
  r"$\lambda^*$ gibt an, um wie viel der optimale Funktionswert ungefähr steigt, wenn $c$ um eine Einheit steigt. Zwei Einheiten mehr: $250+2\cdot3=256$.")
Q("N:Aussagen zu Lagrange", r"Sie optimieren $f(x,y)$ unter der Nebenbedingung $g(x,y)=c$. Welche Aussage über eine stationäre Stelle der Lagrange-Funktion ist FALSCH?",
  r"Zielfunktion und Nebenbedingung haben dort immer den gleichen Funktionswert.", [r"Die Höhenlinie von $f$ und die Nebenbedingung haben dort die gleiche Steigung (wenn $g_y\ne0$ und $f_y\ne0$).", r"Die Nebenbedingung ist dort erfüllt.", r"Die partiellen Ableitungen von $f$ müssen dort nicht null sein."],
  r"Gleich sind die Steigungen ($\frac{f_x}{f_y}=\frac{g_x}{g_y}$), nicht die Funktionswerte. $f_x=\lambda g_x$ ist im Allgemeinen nicht null, und die Ableitung von $L$ nach $\lambda$ ergibt gerade die Nebenbedingung.")
f = exp(2*x)
Q("H:Taylor-Approximation", r"Bestimmen Sie die quadratische Approximation von $f(x)=e^{2x}$ um die Stelle $x_0=0$.",
  r"$1+2x+2x^2$", [r"$1+2x+4x^2$", r"$1+x+\frac12x^2$", r"$1+2x+x^2$"],
  r"$f(0)=1$, $f'(0)=2$, $f''(0)=4$. Also $f(x)\approx1+2x+\frac42x^2=1+2x+2x^2$. Häufiger Fehler: das $\frac12$ vor $f''$ vergessen.",
  eq(series(f,x,0,3).removeO(), 1+2*x+2*x**2))
Q("G:Grenzwert im Unendlichen", r"Bestimmen Sie $\lim_{x\to\infty}\frac{4x^2-x}{3x-2x^2}$.",
  r"$-2$", [r"$\frac43$", r"$2$", r"$\infty$"],
  r"Durch die höchste Potenz $x^2$ teilen: $\frac{4-\frac1x}{\frac3x-2}\to\frac4{-2}=-2$.", limit((4*x**2-x)/(3*x-2*x**2), x, oo) == -2)
Q("G:Einseitige Grenzwerte", r"Bestimmen Sie $\lim_{x\to3}\frac{|x-3|}{x-3}$.",
  r"Der Grenzwert existiert nicht.", [r"$1$", r"$-1$", r"$0$"],
  r"Von rechts ist der Bruch immer $1$, von links immer $-1$. Die einseitigen Grenzwerte sind verschieden, also existiert der Grenzwert nicht.",
  limit(Abs(x-3)/(x-3), x, 3, "+") == 1, limit(Abs(x-3)/(x-3), x, 3, "-") == -1)
Q("G:Regel von de l’Hospital", r"Bestimmen Sie $\lim_{x\to0}\frac{e^x-1-x}{x^2}$.",
  r"$\frac12$", [r"$0$", r"$1$", r"Der Grenzwert existiert nicht."],
  r"Zähler und Nenner gehen gegen $0$. Mit der Taylorreihe $e^x=1+x+\frac{x^2}2+\dots$ bleibt $\frac{x^2/2}{x^2}=\frac12$ (oder zweimal de l’Hospital: $\frac{e^x}{2}\to\frac12$).",
  limit((exp(x)-1-x)/x**2, x, 0) == Rational(1,2))
Q("L:Notwendig und hinreichend", r"Gegeben sei die wahre Implikation „Wenn $f$ differenzierbar ist, dann ist $f$ stetig“. Welche Aussage folgt daraus?",
  r"Stetigkeit ist notwendig für Differenzierbarkeit.", [r"Stetigkeit ist hinreichend für Differenzierbarkeit.", r"Differenzierbarkeit ist notwendig für Stetigkeit.", r"Ist $f$ nicht differenzierbar, dann ist $f$ nicht stetig."],
  r"Bei $A\Rightarrow B$ ist $A$ hinreichend für $B$ und $B$ notwendig für $A$. Die Kontraposition lautet: nicht stetig, also nicht differenzierbar. $|x|$ zeigt, dass stetig ohne differenzierbar vorkommt.")
Q("L:Quantoren", r"Was ist die Verneinung von „Für alle $x\in\mathbb{R}$ gilt $f(x)>0$“?",
  r"Es gibt ein $x\in\mathbb{R}$ mit $f(x)\le0$.", [r"Für alle $x\in\mathbb{R}$ gilt $f(x)\le0$.", r"Es gibt ein $x\in\mathbb{R}$ mit $f(x)<0$.", r"Für alle $x\in\mathbb{R}$ gilt $f(x)<0$."],
  r"Aus „für alle“ wird „es gibt“, und aus $>$ wird $\le$. Ein einziges Gegenbeispiel genügt, und auch $f(x)=0$ widerlegt die Aussage.")
Q("M:Mengenoperationen", r"Gegeben seien $A=[0,5)$ und $B=(3,8]$. Bestimmen Sie $A\setminus B$.",
  r"$[0,3]$", [r"$[0,3)$", r"$(3,5)$", r"$[5,8]$"],
  r"Aus $A$ wird alles entfernt, was in $B$ liegt, also $(3,5)$. Die $3$ gehört nicht zu $B$ und bleibt deshalb übrig: $[0,3]$.")
Q("M:Definitionsbereich", r"Bestimmen Sie den maximalen Definitionsbereich von $f(x)=\frac{\sqrt{x+2}}{\ln(x)}$.",
  r"$(0,1)\cup(1,\infty)$", [r"$(0,\infty)$", r"$[-2,\infty)$", r"$[-2,1)\cup(1,\infty)$"],
  r"Die Wurzel braucht $x\ge-2$, der Logarithmus $x>0$, und der Nenner darf nicht null sein: $\ln(x)\ne0$, also $x\ne1$. Zusammen: $x>0$ und $x\ne1$.")
Q("M:Umkehrfunktion", r"Bestimmen Sie die Umkehrfunktion von $f(x)=\ln(x-1)+2$ für $x>1$.",
  r"$f^{-1}(x)=e^{x-2}+1$", [r"$f^{-1}(x)=e^{x+2}-1$", r"$f^{-1}(x)=e^{x}-1$", r"$f^{-1}(x)=\frac1{\ln(x-1)+2}$"],
  r"$y=\ln(x-1)+2$ nach $x$ auflösen: $x-1=e^{y-2}$, also $x=e^{y-2}+1$. Der Kehrwert $\frac1{f(x)}$ ist nicht die Umkehrfunktion.",
  eq(log((exp(x-2)+1)-1)+2, x))
Q("O:Konvex und konkav", r"Auf welchem Bereich ist $f(x)=x^3-6x^2+2$ konvex?",
  r"$[2,\infty)$", [r"$(-\infty,2]$", r"$[0,4]$", r"$[4,\infty)$"],
  r"$f''(x)=6x-12\ge0$ gilt für $x\ge2$. Links davon ist $f''<0$, dort ist $f$ konkav, bei $x=2$ liegt der Wendepunkt.",
  solve(diff(x**3-6*x**2+2,x,2), x) == [2])
A = Matrix([[1,2],[3,4]]); B = Matrix([[0,1],[2,1]])
Q("H:Matrizenprodukt", r"Gegeben sind $A=\begin{pmatrix}1&2\\3&4\end{pmatrix}$ und $B=\begin{pmatrix}0&1\\2&1\end{pmatrix}$. Berechnen Sie $A\cdot B$.",
  r"$\begin{pmatrix}4&3\\8&7\end{pmatrix}$", [r"$\begin{pmatrix}3&4\\5&8\end{pmatrix}$", r"$\begin{pmatrix}0&2\\6&4\end{pmatrix}$", r"$\begin{pmatrix}4&8\\3&7\end{pmatrix}$"],
  r"Zeile mal Spalte: $1\cdot0+2\cdot2=4$, $1\cdot1+2\cdot1=3$, $3\cdot0+4\cdot2=8$, $3\cdot1+4\cdot1=7$. $B\cdot A$ ergibt etwas anderes, und elementweises Multiplizieren ist kein Matrizenprodukt.",
  A*B == Matrix([[4,3],[8,7]]), B*A == Matrix([[3,4],[5,8]]))
A = Matrix([[a,2],[8,a]])
Q("H:Determinante", r"Für welche Werte von $a$ ist die Matrix $A=\begin{pmatrix}a&2\\8&a\end{pmatrix}$ nicht invertierbar?",
  r"$a=4$ und $a=-4$", [r"nur $a=4$", r"$a=0$", r"$a=16$"],
  r"Nicht invertierbar heißt $\det(A)=a^2-16=0$, also $a=\pm4$. Die negative Lösung wird gern vergessen.", set(solve(A.det(), a)) == {4, -4})
A = Matrix([[1,3],[3,2]])
Q("H:Definitheit", r"Die Matrix $A=\begin{pmatrix}1&3\\3&2\end{pmatrix}$ ist",
  r"indefinit.", [r"positiv definit.", r"negativ definit.", r"positiv semidefinit."],
  r"$D_1=1>0$, aber $D_2=1\cdot2-3\cdot3=-7<0$. Bei negativer Determinante einer $2\times2$-Matrix gibt es einen positiven und einen negativen Eigenwert: indefinit.",
  A.is_indefinite)
f = log(x**2 + y)
Q("H:Partielle Ableitungen", r"Bestimmen Sie $f_x$ für $f(x,y)=\ln(x^2+y)$.",
  r"$\frac{2x}{x^2+y}$", [r"$\frac1{x^2+y}$", r"$\frac{2x+1}{x^2+y}$", r"$\frac{2x}{y}$"],
  r"Kettenregel: äußere Ableitung $\frac1{x^2+y}$ mal innere Ableitung nach $x$, also $2x$ ($y$ ist konstant). Mit $2x+1$ hätte man $y$ fälschlich mit abgeleitet.",
  eq(diff(f,x), 2*x/(x**2+y)))
Q("N:Cobb-Douglas", r"Ein Haushalt maximiert $u(x,y)=x^2y$ unter der Nebenbedingung $x+4y=12$. Bestimmen Sie $x^*$ und $y^*$.",
  r"$x^*=8$, $y^*=1$", [r"$x^*=4$, $y^*=2$", r"$x^*=6$, $y^*=1{,}5$", r"$x^*=8$, $y^*=4$"],
  r"Anteile: Für $x$ werden $\frac2{2+1}$ des Budgets ausgegeben, also $x^*=8$. Für $y$ bleibt $\frac13\cdot12=4=4y^*$, also $y^*=1$. Kontrolle: $\frac{f_x}{f_y}=\frac{2xy}{x^2}=\frac{2y}x=\frac14=\frac{p_x}{p_y}$.",
  diff((12-4*y)**2*y, y).subs(y,1) == 0, 8+4 == 12)
Q("G:Ableitungsregeln", r"Bestimmen Sie die Ableitung von $f(x)=x^2e^{-x}$.",
  r"$(2x-x^2)e^{-x}$", [r"$2xe^{-x}$", r"$-2xe^{-x}$", r"$(2x+x^2)e^{-x}$"],
  r"Produktregel mit Kettenregel: $2x\cdot e^{-x}+x^2\cdot(-e^{-x})=(2x-x^2)e^{-x}$.", eq(diff(x**2*exp(-x),x), (2*x-x**2)*exp(-x)))
Q("M:Kompakte Mengen", r"Welche der folgenden Mengen im $\mathbb{R}^2$ ist kompakt?",
  r"$\{(x,y)\in\mathbb{R}^2: x^2+y^2\le4,\ x\ge0\}$", [r"$\{(x,y)\in\mathbb{R}^2: x+y\le4\}$", r"$\{(x,y)\in\mathbb{R}^2: x^2+y^2<4\}$", r"$\{(x,y)\in\mathbb{R}^2: xy\le1\}$"],
  r"Kompakt heißt geschlossen und beschränkt. Der halbe Kreis mit Rand erfüllt beides. $x+y\le4$ und $xy\le1$ sind unbeschränkt, beim offenen Kreis fehlt der Rand.")
schreiben(8)
