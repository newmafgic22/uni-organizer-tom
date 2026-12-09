from basis import *
f = x**2*y + y**2
Q("H:Tangentialebene", r"Gegeben sei die Funktion $f(x,y)=x^2y+y^2$. Bestimmen Sie die Gleichung der Tangentialebene im Punkt $(1,2)$.",
  r"$z=4x+5y-8$", [r"$z=4x+5y+6$", r"$z=2x+5y-6$", r"$z=4x+4y-6$"],
  r"$f(1,2)=6$, $f_x=2xy=4$, $f_y=x^2+2y=5$. Also $z=6+4(x-1)+5(y-2)=4x+5y-8$.",
  eq(f.subs({x:1,y:2}) + diff(f,x).subs({x:1,y:2})*(x-1) + diff(f,y).subs({x:1,y:2})*(y-2), 4*x+5*y-8))
Q("M:Konvexe Mengen", r"Welche der folgenden Mengen ist konvex?",
  r"$[1,4]$", [r"$(0,1)\cup(2,3)$", r"$\{(x,y)\in\mathbb{R}^2: x^2+y^2\ge 1\}$", r"$\{1,2\}$"],
  r"Eine Menge ist konvex, wenn mit zwei Punkten auch die ganze Verbindungsstrecke dazugehört. Das gilt für das Intervall $[1,4]$. Bei $(0,1)\cup(2,3)$ und $\{1,2\}$ fehlen Punkte dazwischen, beim Äußeren des Kreises verläuft die Strecke von $(-1,0)$ nach $(1,0)$ durch das Innere.")
f = x**3 - 3*x + y**2
Q("O:Stationäre Stellen", r"Wie viele stationäre Stellen hat die Funktion $f(x,y)=x^3-3x+y^2$?",
  r"2", [r"1", r"3", r"0"],
  r"$f_x=3x^2-3=0$ ergibt $x=\pm1$, $f_y=2y=0$ ergibt $y=0$. Stationär sind also $(1,0)$ und $(-1,0)$.",
  len(solve([diff(f,x),diff(f,y)],[x,y])) == 2)
A = Matrix([[-2,1],[1,-3]])
Q("H:Definitheit", r"Bestimmen Sie die Definitheit der Matrix $A=\begin{pmatrix}-2&1\\1&-3\end{pmatrix}$.",
  r"Negativ definit", [r"Positiv definit", r"Indefinit", r"Positiv semidefinit, aber nicht positiv definit"],
  r"Führende Hauptminoren: $D_1=-2<0$ und $D_2=(-2)(-3)-1=5>0$. Die Vorzeichen wechseln und beginnen mit Minus, also ist $A$ negativ definit.",
  A.det() == 5, A.is_negative_definite)
F = x**2 + x*y + y**2 - 7
Q("H:Implizite Ableitung", r"Gegeben sei die Gleichung $x^2+xy+y^2=7$. Bestimmen Sie die Steigung $\frac{dy}{dx}$ im Punkt $(1,2)$.",
  r"$-\frac45$", [r"$\frac45$", r"$-\frac54$", r"$-\frac34$"],
  r"Mit $F(x,y)=x^2+xy+y^2-7$ gilt $\frac{dy}{dx}=-\frac{F_x}{F_y}=-\frac{2x+y}{x+2y}=-\frac{4}{5}$.",
  F.subs({x:1,y:2}) == 0, (-diff(F,x)/diff(F,y)).subs({x:1,y:2}) == Rational(-4,5))
Q("G:Grenzwert", r"Bestimmen Sie $\lim_{x\to3}\frac{x^2-9}{x^2-5x+6}$.",
  r"$6$", [r"$0$", r"$\frac32$", r"Der Grenzwert existiert nicht."],
  r"Einsetzen ergibt $\frac00$. Faktorisieren: $\frac{(x-3)(x+3)}{(x-3)(x-2)}=\frac{x+3}{x-2}\to\frac61=6$.",
  limit((x**2-9)/(x**2-5*x+6), x, 3) == 6)
f = x**3*y**2
Q("H:Partielle Ableitungen", r"Welcher der folgenden Ausdrücke ist KEINE partielle Ableitung 2. Ordnung der Funktion $f(x,y)=x^3y^2$?",
  r"$6x^2y^2$", [r"$6xy^2$", r"$2x^3$", r"$6x^2y$"],
  r"$f_x=3x^2y^2$, $f_y=2x^3y$. Daraus $f_{xx}=6xy^2$, $f_{yy}=2x^3$ und $f_{xy}=f_{yx}=6x^2y$. $6x^2y^2$ kommt nicht vor.",
  diff(f,x,2) == 6*x*y**2, diff(f,y,2) == 2*x**3, diff(f,x,y) == 6*x**2*y)
Q("M:Injektiv und surjektiv", r"Die Funktion $f:\mathbb{R}\to\mathbb{R}$ mit $f(x)=x^2$ ist …",
  r"weder injektiv noch surjektiv.", [r"injektiv, aber nicht surjektiv.", r"surjektiv, aber nicht injektiv.", r"bijektiv."],
  r"Nicht injektiv, weil $f(-1)=f(1)=1$. Nicht surjektiv, weil negative Zahlen wie $-1$ nie als Funktionswert vorkommen.")
Q("G:Stetigkeit", r"Für welches $a$ ist die folgende Funktion stetig? $f(x)=\begin{cases}ax+1,&x\le1\\ x^2+3,&x>1\end{cases}$",
  r"$a=3$", [r"$a=4$", r"$a=2$", r"$a=-3$"],
  r"An der Stelle $x=1$ müssen beide Stücke denselben Wert liefern: links $a+1$, rechts $1+3=4$. Also $a=3$.",
  solve(a*1+1-(1+3), a) == [3])
Q("M:Kartesisches Produkt", r"Gegeben seien die Mengen $A=\{1,2\}$ und $B=\{u,v,w\}$. Wie viele Elemente hat das kartesische Produkt $A\times B$?",
  r"6", [r"5", r"8", r"9"],
  r"$A\times B$ enthält alle Paare $(a,b)$ mit $a\in A$ und $b\in B$, also $2\cdot3=6$ Paare.")
f = (x**3+y**3)/(x*y)
Q("H:Homogenität", r"Untersuchen Sie die folgende Funktion auf Homogenität: $f(x,y)=\frac{x^3+y^3}{xy}$.",
  r"Die Funktion ist homogen vom Grad 1.", [r"Die Funktion ist homogen vom Grad 3.", r"Die Funktion ist homogen vom Grad 2.", r"Die Funktion ist nicht homogen."],
  r"$f(tx,ty)=\frac{t^3x^3+t^3y^3}{t^2xy}=t\cdot f(x,y)$. Der Grad ist also $3-2=1$.",
  eq(f.subs({x:t*x,y:t*y}, simultaneous=True), t*f))
Q("M:Offene und kompakte Mengen", r"Gegeben sei die Menge $M=\{(x,y)\in\mathbb{R}^2: x^2+y^2<4\}$. Diese Menge ist …",
  r"offen und beschränkt.", [r"kompakt.", r"geschlossen und beschränkt.", r"offen und unbeschränkt."],
  r"Wegen $<$ gehört der Rand (der Kreis mit Radius 2) nicht dazu, die Menge ist offen. Sie liegt im Kreis mit Radius 2, ist also beschränkt. Kompakt wäre sie nur, wenn sie zusätzlich geschlossen wäre.")
Q("L:Implikation", r"Gegeben ist die wahre Implikation $A\Rightarrow B$. Welche der folgenden Aussagen ist dann FALSCH?",
  r"$B$ ist eine hinreichende Bedingung für $A$.", [r"$A$ ist eine hinreichende Bedingung für $B$.", r"$B$ ist eine notwendige Bedingung für $A$.", r"$\neg B\Rightarrow\neg A$ ist ebenfalls wahr."],
  r"Aus $A\Rightarrow B$ folgt: $A$ ist hinreichend für $B$, $B$ ist notwendig für $A$, und die Kontraposition $\neg B\Rightarrow\neg A$ gilt. Dass $B$ hinreichend für $A$ wäre, hieße $B\Rightarrow A$ (Umkehrung), das folgt nicht.")
f = x**2 + 3*x*y
g = Matrix([diff(f,x),diff(f,y)]).subs({x:1,y:1})
Q("H:Gradient", r"Der Gradient der Funktion $f(x,y)=x^2+3xy$ hat im Punkt $(1,1)$ die Länge",
  r"$\sqrt{34}$", [r"$8$", r"$\sqrt{8}$", r"$34$"],
  r"$\nabla f=(2x+3y,\;3x)$, im Punkt $(1,1)$ also $(5,3)$. Länge: $\sqrt{25+9}=\sqrt{34}$.",
  g.norm() == sqrt(34))
Q("G:Ableitung als Grenzwert", r"Bestimmen Sie den Grenzwert $\lim_{x\to a}\frac{x^3-a^3}{x-a}$.",
  r"$3a^2$", [r"$a^2$", r"$0$", r"Der Grenzwert existiert nicht."],
  r"Das ist der Differenzenquotient von $g(x)=x^3$ an der Stelle $a$, der Grenzwert ist also $g'(a)=3a^2$. Alternativ: $x^3-a^3=(x-a)(x^2+ax+a^2)$.",
  limit((x**3-a**3)/(x-a), x, a) == 3*a**2)
f = x**3 - 3*x
Q("O:Globale Extrema", r"Bestimmen Sie die globalen Extrema der Funktion $f(x)=x^3-3x$ auf dem Intervall $[-2,3]$.",
  r"Globales Maximum bei $x=3$. Globales Minimum bei $x=-2$ und $x=1$.", [r"Globales Maximum bei $x=-1$. Globales Minimum bei $x=1$.", r"Globales Maximum bei $x=3$. Eindeutiges globales Minimum bei $x=1$.", r"Globales Maximum bei $x=-1$ und $x=3$. Globales Minimum bei $x=-2$."],
  r"Kandidaten: stationäre Stellen $x=\pm1$ ($f'(x)=3x^2-3$) und die Randpunkte. $f(-2)=-2$, $f(-1)=2$, $f(1)=-2$, $f(3)=18$. Größter Wert 18 bei $x=3$, kleinster Wert $-2$ bei $x=-2$ und $x=1$.",
  [f.subs(x,v) for v in (-2,-1,1,3)] == [-2,2,-2,18])
Q("G:Satz von Weierstraß", r"Für welche der folgenden Funktionen garantiert der Satz von Weierstraß ein globales Maximum und ein globales Minimum?",
  r"$f(x)=x^3-x$ auf $[0,1]$", [r"$f(x)=x^3-x$ auf $(0,1)$", r"$f(x)=\frac1x$ auf $[-1,0)\cup(0,1]$", r"$f(x)=x^2$ auf $[0,\infty)$"],
  r"Weierstraß verlangt eine stetige Funktion auf einer kompakten (geschlossenen und beschränkten) Menge. $(0,1)$ ist nicht geschlossen, $[-1,0)\cup(0,1]$ ebenfalls nicht, $[0,\infty)$ ist nicht beschränkt.")
f = x*exp(2*x)
Q("H:Ableitung", r"Bestimmen Sie die erste Ableitung der Funktion $f(x)=x\,e^{2x}$.",
  r"$f'(x)=e^{2x}(1+2x)$", [r"$f'(x)=2e^{2x}$", r"$f'(x)=e^{2x}(1+x)$", r"$f'(x)=2x\,e^{2x}$"],
  r"Produktregel mit Kettenregel: $f'(x)=1\cdot e^{2x}+x\cdot2e^{2x}=e^{2x}(1+2x)$.",
  eq(diff(f,x), exp(2*x)*(1+2*x)))
m = 2*Matrix([1,2,-2]) - Matrix([3,0,1])
Q("H:Vektoren", r"Gegeben sind die Vektoren $\mathbf p=(1,2,-2)^T$ und $\mathbf q=(3,0,1)^T$. Berechnen Sie die Norm des Vektors $\mathbf m=2\mathbf p-\mathbf q$.",
  r"$\sqrt{42}$", [r"$\sqrt{26}$", r"$10$", r"$42$"],
  r"$\mathbf m=(2-3,\;4-0,\;-4-1)=(-1,4,-5)$. Norm: $\sqrt{1+16+25}=\sqrt{42}$.",
  m.norm() == sqrt(42))
Q("M:Randpunkte", r"Bestimmen Sie die Randpunkte der Menge $A=[0,2)\cup\{5\}$.",
  r"$\{0,2,5\}$", [r"$\{0,2\}$", r"$\{2,5\}$", r"$\{0,5\}$"],
  r"Randpunkt ist jeder Punkt, in dessen Umgebung immer Punkte aus $A$ und aus dem Komplement liegen. Das gilt für $0$, für $2$ (gehört nicht zu $A$, ist aber Randpunkt) und für den isolierten Punkt $5$.")
Q("G:Differenzierbarkeit", r"Gegeben sei die Funktion $f(x)=|x-2|$. An der Stelle $x_0=2$ ist die Funktion …",
  r"stetig, aber nicht differenzierbar.", [r"stetig und differenzierbar.", r"differenzierbar, aber nicht stetig.", r"weder stetig noch differenzierbar."],
  r"Beide einseitigen Grenzwerte sind $0=f(2)$, also stetig. Die Steigung ist links $-1$ und rechts $+1$ (Knick), also existiert die Ableitung dort nicht.")
Q("O:Konvex und konkav", r"Die Funktion $f(x)=\ln(x)$ ist auf ihrem Definitionsbereich $(0,\infty)$ …",
  r"streng konkav.", [r"streng konvex.", r"konvex und konkav.", r"weder konvex noch konkav."],
  r"$f'(x)=\frac1x$ und $f''(x)=-\frac1{x^2}<0$ für alle $x>0$. Eine überall negative zweite Ableitung bedeutet streng konkav.",
  diff(log(x),x,2) == -1/x**2)
L = x*y - lam*(2*x+y-40)
sol = solve([diff(L,x),diff(L,y),2*x+y-40],[x,y,lam],dict=True)[0]
Q("N:Lagrange", r"Maximieren Sie $f(x,y)=xy$ unter der Nebenbedingung $2x+y=40$ mit der Methode von Lagrange. Welchen Wert hat der Lagrange-Multiplikator $\lambda$ im Optimum (dem Betrag nach)?",
  r"$10$", [r"$20$", r"$5$", r"$200$"],
  r"$L=xy-\lambda(2x+y-40)$. Aus $y=2\lambda$ und $x=\lambda$ folgt $y=2x$. Einsetzen: $2x+2x=40$, also $x=10$, $y=20$ und $\lambda=x=10$.",
  sol[x] == 10, sol[y] == 20, abs(sol[lam]) == 10)
A = Matrix([[2,1,0],[1,3,1],[0,1,2]])
Q("H:Determinante", r"Betrachten Sie die Matrix $A=\begin{pmatrix}2&1&0\\1&3&1\\0&1&2\end{pmatrix}$. Die Determinante von $A$ ist gleich",
  r"$8$", [r"$10$", r"$12$", r"$6$"],
  r"Entwicklung nach der ersten Zeile: $2\cdot(3\cdot2-1\cdot1)-1\cdot(1\cdot2-1\cdot0)+0=10-2=8$.",
  A.det() == 8)
Q("H:Taylor-Approximation", r"Bestimmen Sie die quadratische Approximation der Funktion $f(x)=e^{2x}$ um die Stelle $x_0=0$.",
  r"$1+2x+2x^2$", [r"$1+2x+4x^2$", r"$1+x+\frac12x^2$", r"$1+2x+x^2$"],
  r"$f(0)=1$, $f'(0)=2$, $f''(0)=4$. Also $f(x)\approx1+2x+\frac42x^2=1+2x+2x^2$.",
  series(exp(2*x),x,0,3).removeO() == 1+2*x+2*x**2)
schreiben(1)
