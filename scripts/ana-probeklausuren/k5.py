from basis import *
f = log(x) + y**2; P = {x:1,y:1}
Q("H:Tangentialebene", r"Gegeben sei die Funktion $f(x,y)=\ln(x)+y^2$. Bestimmen Sie die Tangentialebene im Punkt $(1,1)$.",
  r"$z=x+2y-2$", [r"$z=x+2y+1$", r"$z=x+y-1$", r"$z=x+2y-3$"],
  r"$f(1,1)=1$, $f_x=\frac1x=1$, $f_y=2y=2$. Also $z=1+(x-1)+2(y-1)=x+2y-2$.",
  eq(f.subs(P)+diff(f,x).subs(P)*(x-1)+diff(f,y).subs(P)*(y-1), x+2*y-2))
Q("G:Grenzwert", r"Bestimmen Sie $\lim_{x\to2}\frac{x^2+x-6}{x-2}$.",
  r"$5$", [r"$0$", r"$3$", r"Der Grenzwert existiert nicht."],
  r"Faktorisieren: $x^2+x-6=(x-2)(x+3)$. Nach dem Kürzen bleibt $x+3\to5$.",
  limit((x**2+x-6)/(x-2), x, 2) == 5)
f = x/(x**2+1)
Q("H:Ableitung", r"Bestimmen Sie die erste Ableitung der Funktion $f(x)=\frac{x}{x^2+1}$.",
  r"$f'(x)=\frac{1-x^2}{(x^2+1)^2}$", [r"$f'(x)=\frac{1+x^2}{(x^2+1)^2}$", r"$f'(x)=\frac{1}{2x}$", r"$f'(x)=\frac{1-x^2}{x^2+1}$"],
  r"Quotientenregel: $\frac{1\cdot(x^2+1)-x\cdot2x}{(x^2+1)^2}=\frac{1-x^2}{(x^2+1)^2}$.",
  eq(diff(f,x), (1-x**2)/(x**2+1)**2))
xp, yp = symbols("xp yp", positive=True)
L = sqrt(xp*yp) - lam*(2*xp+4*yp-80)
sol = solve([diff(L,xp),diff(L,yp),2*xp+4*yp-80],[xp,yp,lam],dict=True)
Q("N:Nutzenmaximierung", r"Ein Individuum maximiert seinen Nutzen $U(x,y)=x^{1/2}y^{1/2}$ unter der Budgetbedingung $2x+4y=80$. Welche Kombination $(x,y)$ ist das Nutzenmaximum?",
  r"$(20,10)$", [r"$(10,15)$", r"$(10,20)$", r"$(30,5)$"],
  r"Bei gleichen Exponenten wird für beide Güter gleich viel ausgegeben, je $40$: $x=\frac{40}{2}=20$, $y=\frac{40}{4}=10$. Mit Lagrange: $\frac{U_x}{U_y}=\frac yx=\frac24$, also $x=2y$ und $4y+4y=80$.",
  len(sol) == 1, sol[0][xp] == 20, sol[0][yp] == 10)
Q("L:Kontraposition", r"Wir betrachten die wahre Implikation $\neg A\Rightarrow B$. Welche der folgenden Aussagen ist dazu logisch äquivalent?",
  r"$\neg B\Rightarrow A$", [r"$B\Rightarrow\neg A$", r"$A\Rightarrow\neg B$", r"$\neg B\Rightarrow\neg A$"],
  r"Kontraposition: Beide Seiten verneinen und vertauschen. Aus $\neg A\Rightarrow B$ wird $\neg B\Rightarrow\neg(\neg A)$, also $\neg B\Rightarrow A$.")
Q("M:Randpunkte", r"Die Menge der Randpunkte von $M=\{(x,y)\in\mathbb{R}^2: x^2+y^2\le1\}$ ist",
  r"$\{(x,y)\in\mathbb{R}^2: x^2+y^2=1\}$", [r"$\{(x,y)\in\mathbb{R}^2: x^2+y^2<1\}$", r"die leere Menge, weil $M$ geschlossen ist.", r"$\{(1,0),(-1,0),(0,1),(0,-1)\}$"],
  r"Randpunkte sind die Punkte, in deren Umgebung immer Punkte aus $M$ und aus dem Komplement liegen: Das ist die ganze Kreislinie. Geschlossen heißt gerade, dass alle Randpunkte zu $M$ gehören.")
f = x**2*y - y
ss = solve([diff(f,x),diff(f,y)],[x,y],dict=True)
Q("O:Stationäre Stellen", r"Die Funktion $f(x,y)=x^2y-y$ hat die stationären Stellen $(1,0)$ und $(-1,0)$. Welche Aussage ist WAHR?",
  r"Beide sind Sattelpunkte.", [r"Beide sind lokale Minima.", r"$(1,0)$ ist ein lokales Minimum, $(-1,0)$ ein lokales Maximum.", r"Beide sind lokale Maxima."],
  r"Hesse-Matrix: $\begin{pmatrix}2y&2x\\2x&0\end{pmatrix}$. In beiden Punkten ist $y=0$ und die Determinante $-4x^2=-4<0$: indefinit, also Sattelpunkte.",
  len(ss) == 2, all(hessian(f,[x,y]).subs(s_).det() == -4 for s_ in ss))
Q("H:Determinante", r"Die Determinante der Matrix $A=\begin{pmatrix}4&3\\2&5\end{pmatrix}$ ist gleich",
  r"$14$", [r"$26$", r"$20$", r"$-14$"],
  r"$\det A=4\cdot5-3\cdot2=20-6=14$.",
  Matrix([[4,3],[2,5]]).det() == 14)
Q("G:Stetigkeit", r"Gegeben sei $f(x)=\frac{x^2-9}{x-3}$ für $x\ne3$ und $f(3)=a$. Für welches $a$ ist $f$ eine stetige Funktion?",
  r"$a=6$", [r"$a=3$", r"$a=0$", r"$a=9$"],
  r"Für $x\ne3$ ist $f(x)=x+3$, der Grenzwert für $x\to3$ ist $6$. Stetig ist $f$ nur, wenn $f(3)=6$.",
  limit((x**2-9)/(x-3), x, 3) == 6)
Q("H:Höhenlinien", r"Gegeben sei die Funktion $f(x,y)=x^2+y^2$. Die Höhenlinie zum Niveau $c=4$ ist …",
  r"ein Kreis um den Ursprung mit Radius 2.", [r"ein Kreis um den Ursprung mit Radius 4.", r"eine Gerade durch den Punkt $(2,2)$.", r"eine Parabel mit Scheitel im Ursprung."],
  r"Die Höhenlinie enthält alle Punkte mit $x^2+y^2=4$. Das ist die Kreisgleichung mit Radius $\sqrt4=2$.")
fs = (x+y**2).subs({x:s*t, y:s-t})
Q("H:Kettenregel", r"Gegeben sei $f(x,y)=x+y^2$ mit $x(s,t)=st$ und $y(s,t)=s-t$. Bestimmen Sie $\frac{\partial f}{\partial t}$.",
  r"$2t-s$", [r"$3s-2t$", r"$s+2t$", r"$s-2t$"],
  r"$\frac{\partial f}{\partial t}=f_x\cdot x_t+f_y\cdot y_t=1\cdot s+2y\cdot(-1)=s-2(s-t)=2t-s$.",
  eq(diff(fs,t), 2*t-s))
Q("M:Injektiv und surjektiv", r"Die Funktion $f:\mathbb{R}\to[0,\infty)$ mit $f(x)=x^2$ ist …",
  r"surjektiv, aber nicht injektiv.", [r"injektiv, aber nicht surjektiv.", r"bijektiv.", r"weder injektiv noch surjektiv."],
  r"Jeder Wert $y\ge0$ wird erreicht (z. B. durch $x=\sqrt y$), also surjektiv auf $[0,\infty)$. Nicht injektiv, weil $f(-1)=f(1)$.")
f = 5*x**2*y**3
Q("H:Homogenität", r"Die Funktion $f(x,y)=5x^2y^3$ ist homogen vom Grad",
  r"$5$", [r"$6$", r"$3$", r"$2$"],
  r"$f(tx,ty)=5\,t^2x^2\,t^3y^3=t^5f(x,y)$. Die Exponenten werden addiert: $2+3=5$. Der Vorfaktor 5 spielt keine Rolle.",
  eq(f.subs({x:t*x,y:t*y}, simultaneous=True), t**5*f))
Q("O:Bedingungen für Extrema", r"Die Funktion $f(x)=x^4$ hat bei $x_0=0$ ein globales Minimum, obwohl $f''(0)=0$ gilt. Das zeigt, dass die Bedingung $f''(x_0)>0$ für ein lokales Minimum …",
  r"hinreichend, aber nicht notwendig ist.", [r"notwendig, aber nicht hinreichend ist.", r"notwendig und hinreichend ist.", r"weder notwendig noch hinreichend ist."],
  r"$f'(x_0)=0$ zusammen mit $f''(x_0)>0$ garantiert ein lokales Minimum (hinreichend). Es gibt aber Minima wie bei $x^4$, bei denen $f''(x_0)=0$ ist, also ist die Bedingung nicht notwendig.",
  diff(x**4,x,2).subs(x,0) == 0)
f = x*y**2
Q("H:Totales Differential", r"Bestimmen Sie das totale Differential der Funktion $f(x,y)=xy^2$.",
  r"$df=y^2\,dx+2xy\,dy$", [r"$df=2xy\,dx+y^2\,dy$", r"$df=y^2+2xy$", r"$df=2y\,dx\,dy$"],
  r"$df=f_x\,dx+f_y\,dy$ mit $f_x=y^2$ und $f_y=2xy$.",
  diff(f,x) == y**2, diff(f,y) == 2*x*y)
Q("G:Satz von Weierstraß", r"Welche Aussage gibt den Extremwertsatz von Weierstraß richtig wieder?",
  r"Eine stetige Funktion auf einer kompakten Menge besitzt ein globales Maximum und ein globales Minimum.", [r"Eine stetige Funktion auf einer offenen Menge besitzt ein globales Maximum und ein globales Minimum.", r"Eine Funktion besitzt nur dann ein globales Maximum, wenn sie stetig und ihr Definitionsbereich kompakt ist.", r"Eine differenzierbare Funktion besitzt an jeder stationären Stelle ein Extremum."],
  r"Weierstraß: stetig + kompakter Definitionsbereich $\Rightarrow$ globales Maximum und Minimum existieren. Die Bedingung ist nur hinreichend: Auch unstetige Funktionen oder Funktionen auf nicht kompakten Mengen können Extrema haben.")
Q("H:Vektoren", r"Die Norm des Vektors $\mathbf v=(3,-4,12)^T$ ist",
  r"$13$", [r"$11$", r"$19$", r"$\sqrt{13}$"],
  r"$\|\mathbf v\|=\sqrt{9+16+144}=\sqrt{169}=13$.",
  Matrix([3,-4,12]).norm() == 13)
Q("O:Konvex und konkav", r"Die Funktion $f(x)=x^3$ ist auf $\mathbb{R}$ …",
  r"weder konvex noch konkav.", [r"streng konvex.", r"streng konkav.", r"konvex und konkav."],
  r"$f''(x)=6x$ ist für $x<0$ negativ und für $x>0$ positiv. Die Krümmung wechselt bei $x=0$, also ist $f$ auf ganz $\mathbb{R}$ weder konvex noch konkav.",
  diff(x**3,x,2) == 6*x)
Q("N:Geometrische Deutung", r"Im Optimum eines Lagrange-Problems (Maximierung von $f$ unter $g(x,y)=c$, mit $\nabla g\ne0$) gilt:",
  r"Die Höhenlinie von $f$ berührt die Nebenbedingung, die Gradienten von $f$ und $g$ sind parallel.", [r"Die Höhenlinie von $f$ schneidet die Nebenbedingung im rechten Winkel.", r"Der Gradient von $f$ ist null.", r"Die Gradienten von $f$ und $g$ stehen senkrecht aufeinander."],
  r"Die Bedingungen erster Ordnung lauten $\nabla f=\lambda\nabla g$: Die Gradienten sind parallel, die Höhenlinie von $f$ und die Nebenbedingung haben dieselbe Steigung (Tangentialpunkt). Der Gradient von $f$ muss dabei nicht null sein.")
f = x**3 + x*y**2
Q("H:Hesse-Matrix", r"Bestimmen Sie die Hesse-Matrix der Funktion $f(x,y)=x^3+xy^2$.",
  r"$\begin{pmatrix}6x&2y\\2y&2x\end{pmatrix}$", [r"$\begin{pmatrix}6x&2y\\2y&2y\end{pmatrix}$", r"$\begin{pmatrix}3x^2+y^2&2xy\\2xy&2x\end{pmatrix}$", r"$\begin{pmatrix}6x&2x\\2x&2y\end{pmatrix}$"],
  r"$f_x=3x^2+y^2$, $f_y=2xy$. Daraus $f_{xx}=6x$, $f_{xy}=f_{yx}=2y$, $f_{yy}=2x$.",
  hessian(f,[x,y]) == Matrix([[6*x,2*y],[2*y,2*x]]))
Q("L:Quantoren", r"Wie lautet die Verneinung der Aussage „Es gibt ein $x\in\mathbb{R}$ mit $x^2=-1$“?",
  r"Für alle $x\in\mathbb{R}$ gilt $x^2\ne-1$.", [r"Es gibt ein $x\in\mathbb{R}$ mit $x^2\ne-1$.", r"Für alle $x\in\mathbb{R}$ gilt $x^2=-1$.", r"Es gibt kein $x\in\mathbb{R}$ mit $x^2\ne-1$."],
  r"Eine Existenzaussage wird verneint, indem man sie für alle Elemente ausschließt: $\neg(\exists x: P(x))\Leftrightarrow\forall x:\neg P(x)$.")
Q("H:Lineare Approximation", r"Schätzen Sie $e^{0{,}1}$ mit der linearen Approximation von $f(x)=e^x$ an der Stelle $x_0=0$.",
  r"$1{,}1$", [r"$1{,}01$", r"$1{,}105$", r"$0{,}1$"],
  r"$f(0)=1$, $f'(0)=1$, also $e^x\approx1+x$ und $e^{0{,}1}\approx1{,}1$. ($1{,}105$ wäre die quadratische Approximation.)",
  1 + Rational(1,10) + Rational(1,200) == Rational(1105,1000))
f = x*exp(-x)
Q("O:Extremum bestimmen", r"An welcher Stelle nimmt die Funktion $f(x)=x\,e^{-x}$ ihr globales Maximum an?",
  r"$x=1$", [r"$x=0$", r"$x=-1$", r"$x=e$"],
  r"$f'(x)=e^{-x}-xe^{-x}=e^{-x}(1-x)=0$ ergibt $x=1$. Für $x<1$ ist $f'>0$, für $x>1$ ist $f'<0$: Die Funktion steigt bis $x=1$ und fällt danach, also globales Maximum.",
  solve(diff(f,x),x) == [1])
Q("M:Definitionsbereich", r"Der maximale Definitionsbereich der Funktion $f(x)=\frac{\ln(x-3)}{\sqrt{5-x}}$ ist",
  r"$(3,5)$", [r"$[3,5]$", r"$(3,5]$", r"$(3,\infty)$"],
  r"Der Logarithmus verlangt $x-3>0$, also $x>3$. Die Wurzel im Nenner verlangt $5-x>0$, also $x<5$ (bei $x=5$ würde durch null geteilt). Zusammen $(3,5)$.")
Q("H:Satz von Young", r"Sei $f(x,y)$ zweimal stetig partiell differenzierbar. Welche Aussage ist dann stets WAHR?",
  r"$f_{xy}=f_{yx}$", [r"$f_{xx}=f_{yy}$", r"$f_{xy}=f_x\cdot f_y$", r"$f_{xy}=0$"],
  r"Satz von Young: Bei stetigen zweiten partiellen Ableitungen kommt es auf die Reihenfolge des Ableitens nicht an. Deshalb ist die Hesse-Matrix symmetrisch.")
schreiben(5)
