from basis import *
Q("L:Kontraposition", r"Folgendes ist wahr: Immer wenn Anna lernt, besteht sie die Klausur. Welche der folgenden Aussagen folgt daraus zwingend?",
  r"Wenn Anna die Klausur nicht besteht, hat sie nicht gelernt.", [r"Wenn Anna die Klausur besteht, hat sie gelernt.", r"Wenn Anna nicht lernt, besteht sie die Klausur nicht.", r"Anna besteht die Klausur genau dann, wenn sie lernt."],
  r"$A\Rightarrow B$ ist äquivalent zur Kontraposition $\neg B\Rightarrow\neg A$. Die Umkehrung $B\Rightarrow A$ und $\neg A\Rightarrow\neg B$ folgen nicht, also auch keine Äquivalenz.")
inv = (log(y-3)+1)/2
Q("M:Umkehrfunktion", r"Die Umkehrfunktion von $f(x)=e^{2x-1}+3$ mit Definitionsbereich $\mathbb{R}$ und Wertebereich $(3,\infty)$ lautet",
  r"$f^{-1}(y)=\frac{\ln(y-3)+1}{2}$", [r"$f^{-1}(y)=\frac{\ln(y)-3+1}{2}$", r"$f^{-1}(y)=\frac{\ln(y-3)-1}{2}$", r"$f^{-1}(y)=2\ln(y-3)+1$"],
  r"$y=e^{2x-1}+3\;\Rightarrow\;y-3=e^{2x-1}\;\Rightarrow\;\ln(y-3)=2x-1\;\Rightarrow\;x=\frac{\ln(y-3)+1}{2}$.",
  eq(inv.subs(y, exp(2*x-1)+3), x))
Q("G:Grenzwert", r"Berechnen Sie den Grenzwert $\lim_{x\to0}\frac{\sqrt{x+4}-2}{x}$.",
  r"$\frac14$", [r"$\frac12$", r"$0$", r"Der Grenzwert existiert nicht."],
  r"Erweitern mit $\sqrt{x+4}+2$: $\frac{(x+4)-4}{x(\sqrt{x+4}+2)}=\frac{1}{\sqrt{x+4}+2}\to\frac14$. (Es ist auch die Ableitung von $\sqrt{x}$ an der Stelle 4.)",
  limit((sqrt(x+4)-2)/x, x, 0) == Rational(1,4))
Q("H:Lineare Approximation", r"Bestimmen Sie die lineare Approximation von $f(x)=\sqrt{x}$ an der Stelle $x_0=4$.",
  r"$1+\frac14x$", [r"$2+\frac14x$", r"$2+\frac12(x-4)$", r"$1+\frac12x$"],
  r"$f(4)=2$, $f'(x)=\frac{1}{2\sqrt x}$, $f'(4)=\frac14$. Also $f(x)\approx2+\frac14(x-4)=1+\frac14x$.",
  eq(2+diff(sqrt(x),x).subs(x,4)*(x-4), 1+x/4))
f = x**2 + x*y; P = {x:2,y:1}
Q("H:Tangentialebene", r"Gegeben sei die Funktion $f(x,y)=x^2+xy$. Bestimmen Sie die Tangentialebene im Punkt $(2,1,f(2,1))$.",
  r"$z=5x+2y-6$", [r"$z=5x+2y+6$", r"$z=4x+2y-4$", r"$z=5x+y-5$"],
  r"$f(2,1)=6$, $f_x=2x+y=5$, $f_y=x=2$. Also $z=6+5(x-2)+2(y-1)=5x+2y-6$.",
  eq(f.subs(P)+diff(f,x).subs(P)*(x-2)+diff(f,y).subs(P)*(y-1), 5*x+2*y-6))
L = x*y**2 - lam*(2*x+y-30)
sol = [s_ for s_ in solve([diff(L,x),diff(L,y),2*x+y-30],[x,y,lam],dict=True) if s_[x] > 0 and s_[y] > 0]
Q("N:Nutzenmaximierung", r"Ein Individuum maximiert seinen Nutzen $U(x,y)=xy^2$ unter der Nebenbedingung $2x+y=30$. Welche Kombination $(x,y)$ ist das Nutzenmaximum?",
  r"$(5,20)$", [r"$(10,10)$", r"$(7{,}5;\,15)$", r"$(20,5)$"],
  r"Lagrange: $y^2=2\lambda$ und $2xy=\lambda$. Daraus $y^2=4xy$, also $y=4x$. Einsetzen: $2x+4x=30$, $x=5$, $y=20$.",
  len(sol) == 1, sol[0][x] == 5, sol[0][y] == 20)
Q("G:Stückweise Funktion", r"Betrachten Sie die Funktion $f(x)=x^2$ für $x<1$ und $f(x)=2x-1$ für $x\ge1$. An der Stelle $x=1$ ist die Funktion …",
  r"stetig und differenzierbar.", [r"stetig, aber nicht differenzierbar.", r"nicht stetig.", r"differenzierbar, aber nicht stetig."],
  r"Werte: links $1^2=1$, rechts $2-1=1$, also stetig. Steigungen: links $2x=2$, rechts $2$. Beide stimmen überein, also ist $f$ dort auch differenzierbar.",
  (x**2).subs(x,1) == (2*x-1).subs(x,1), diff(x**2,x).subs(x,1) == 2)
Q("M:Randpunkte", r"Bestimmen Sie die Randpunkte der Menge $M=(1,3)\cup[3,6)$.",
  r"$\{1,6\}$", [r"$\{1,3,6\}$", r"$\{3\}$", r"$\{1,3\}$"],
  r"$(1,3)\cup[3,6)=(1,6)$. Der Punkt 3 liegt im Inneren, Randpunkte sind nur $1$ und $6$.")
A = Matrix([[2,1,4],[1,3,0],[4,0,5]])
Q("H:Hauptminoren", r"Welche der folgenden Zahlen ist eine führende Hauptminore der Matrix $\begin{pmatrix}2&1&4\\1&3&0\\4&0&5\end{pmatrix}$?",
  r"$5$", [r"$15$", r"$-6$", r"$3$"],
  r"Führende Hauptminoren entstehen aus den linken oberen Teilmatrizen: $D_1=2$, $D_2=2\cdot3-1\cdot1=5$, $D_3=\det A=-23$. $15$ und $-6$ sind Hauptminoren, aber keine führenden.",
  A[:2,:2].det() == 5, A.det() == -23)
F = x**3 + 2*x*y - 12
Q("H:Höhenlinie", r"Berechnen Sie die Steigung $\frac{dy}{dx}$ der Höhenlinie $x^3+2xy=12$ an der Stelle $(2,1)$.",
  r"$-\frac72$", [r"$\frac72$", r"$-\frac27$", r"$-3$"],
  r"$\frac{dy}{dx}=-\frac{F_x}{F_y}=-\frac{3x^2+2y}{2x}=-\frac{14}{4}=-\frac72$.",
  F.subs({x:2,y:1}) == 0, (-diff(F,x)/diff(F,y)).subs({x:2,y:1}) == Rational(-7,2))
Q("H:Partielle Ableitungen", r"Wie viele partielle Ableitungen 2. Ordnung hat eine Funktion $f(x,y,z)$ von drei Variablen (gemischte Ableitungen in jeder Reihenfolge einzeln gezählt)?",
  r"9", [r"3", r"6", r"8"],
  r"Für jede der 3 ersten Ableitungen kann wieder nach 3 Variablen abgeleitet werden: $3\cdot3=9$ (die Hesse-Matrix ist $3\times3$).")
Q("G:Einseitige Grenzwerte", r"Betrachten Sie den Grenzwert $\lim_{x\to2}\frac{|x-2|}{x-2}$. Welche Aussage ist WAHR?",
  r"Der Grenzwert existiert nicht, weil links- und rechtsseitiger Grenzwert verschieden sind.", [r"Der Grenzwert ist $1$.", r"Der Grenzwert ist $0$.", r"Der Grenzwert ist $-1$."],
  r"Für $x>2$ ist der Bruch $+1$, für $x<2$ ist er $-1$. Die einseitigen Grenzwerte stimmen nicht überein, also existiert der Grenzwert nicht.",
  limit(abs(x-2)/(x-2), x, 2, "+") == 1, limit(abs(x-2)/(x-2), x, 2, "-") == -1)
Q("M:Kompakte Mengen", r"Welche der folgenden Mengen ist kompakt?",
  r"$[0,1]\cup[2,3]$", [r"$(0,1]$", r"$[0,\infty)$", r"$\{(x,y)\in\mathbb{R}^2: x+y=1\}$"],
  r"Kompakt = geschlossen und beschränkt. $[0,1]\cup[2,3]$ erfüllt beides. $(0,1]$ ist nicht geschlossen, $[0,\infty)$ und die Gerade $x+y=1$ sind nicht beschränkt.")
Q("H:Determinante", r"Für welche Werte von $a$ ist die Determinante der Matrix $A=\begin{pmatrix}a&2\\8&a\end{pmatrix}$ gleich null?",
  r"$a=4$ oder $a=-4$", [r"nur $a=4$", r"$a=16$", r"$a=0$"],
  r"$\det A=a^2-16=0$ ergibt $a=\pm4$.",
  set(solve(Matrix([[a,2],[8,a]]).det(), a)) == {4,-4})
f = log(x**2+y)
Q("H:Partielle Ableitungen", r"Bestimmen Sie die partielle Ableitung erster Ordnung nach $x$ der Funktion $f(x,y)=\ln(x^2+y)$.",
  r"$\frac{2x}{x^2+y}$", [r"$\frac{1}{x^2+y}$", r"$\frac{2x+1}{x^2+y}$", r"$\frac{2x}{y}$"],
  r"Kettenregel: äußere Ableitung $\frac{1}{x^2+y}$ mal innere Ableitung nach $x$, also $2x$.",
  eq(diff(f,x), 2*x/(x**2+y)))
f = x**2 + y**2 - 4*x + 6*y
Q("O:Extremum bestimmen", r"Die Funktion $f(x,y)=x^2+y^2-4x+6y$ hat im Punkt $(2,-3)$ …",
  r"ein lokales Minimum.", [r"ein lokales Maximum.", r"einen Sattelpunkt.", r"keine stationäre Stelle."],
  r"$f_x=2x-4=0$ und $f_y=2y+6=0$ ergeben $(2,-3)$. Die Hesse-Matrix $\begin{pmatrix}2&0\\0&2\end{pmatrix}$ ist positiv definit, also liegt ein lokales (hier sogar globales) Minimum vor.",
  solve([diff(f,x),diff(f,y)],[x,y]) == {x:2,y:-3}, hessian(f,[x,y]).is_positive_definite)
f = x**2*y; fs = f.subs({x:2*s+t, y:s*t})
Q("H:Kettenregel", r"Gegeben sei $f(x,y)=x^2y$ mit $x(s,t)=2s+t$ und $y(s,t)=st$. Bestimmen Sie $\frac{\partial f}{\partial s}$ an der Stelle $(s,t)=(1,1)$.",
  r"$21$", [r"$12$", r"$15$", r"$9$"],
  r"Bei $(s,t)=(1,1)$ ist $x=3$, $y=1$. $\frac{\partial f}{\partial s}=f_x\cdot x_s+f_y\cdot y_s=2xy\cdot2+x^2\cdot t=6\cdot2+9\cdot1=21$.",
  diff(fs,s).subs({s:1,t:1}) == 21)
Q("H:Differential", r"Gegeben sei die Funktion $f(x)=x^2+\ln(x)$. Bestimmen Sie das Differential $df$.",
  r"$df=\left(2x+\frac1x\right)dx$", [r"$df=2x+\frac1x$", r"$df=\left(2x+\ln x\right)dx$", r"$df=\left(x^2+\ln x\right)dx$"],
  r"Das Differential ist $df=f'(x)\,dx$ mit $f'(x)=2x+\frac1x$. Ohne $dx$ wäre es nur die Ableitung.",
  eq(diff(x**2+log(x),x), 2*x+1/x))
Q("M:Injektiv und surjektiv", r"Gegeben sei die Funktion $f(x)=\ln(x)$ mit Definitionsbereich $(0,\infty)$ und Wertebereich $\mathbb{R}$. Diese Funktion ist …",
  r"bijektiv.", [r"injektiv, aber nicht surjektiv.", r"surjektiv, aber nicht injektiv.", r"weder injektiv noch surjektiv."],
  r"$\ln$ ist streng monoton wachsend (injektiv) und nimmt jeden reellen Wert an (surjektiv auf $\mathbb{R}$), also bijektiv. Die Umkehrfunktion ist $e^y$.")
Q("L:Wahrheitswerte", r"Die Implikation $A\Rightarrow B$ ist genau dann FALSCH, wenn …",
  r"$A$ wahr und $B$ falsch ist.", [r"$A$ falsch und $B$ wahr ist.", r"$A$ und $B$ beide falsch sind.", r"$A$ falsch ist."],
  r"Eine Implikation ist nur in einem Fall falsch: wenn die Voraussetzung wahr ist und die Folgerung falsch. Ist $A$ falsch, ist $A\Rightarrow B$ immer wahr.")
Q("O:Kritische Punkte", r"Gegeben ist die Funktion $f(x)=|x^2-1|$. Wie viele kritische Punkte hat die Funktion?",
  r"3", [r"1", r"2", r"0"],
  r"Kritische Punkte sind stationäre Stellen und Stellen, an denen $f$ nicht differenzierbar ist. Stationär: $x=0$ (dort $f(x)=1-x^2$, $f'=-2x=0$). Nicht differenzierbar: die Knicke bei $x=-1$ und $x=1$. Zusammen 3.")
Q("H:Homogenität", r"Gegeben sei eine Funktion $f(x,y)$ mit $f(2,4)=7$. Wenn die Funktion homogen vom Grad 0 ist, dann gilt",
  r"$f(6,12)=7$", [r"$f(6,12)=21$", r"$f(6,12)=0$", r"$f(6,12)=63$"],
  r"Homogen vom Grad 0 heißt $f(tx,ty)=t^0f(x,y)=f(x,y)$. Mit $t=3$: $f(6,12)=f(2,4)=7$.")
f = x**2 + x*y + y**2
Q("O:Konvexität", r"Die Funktion $f(x,y)=x^2+xy+y^2$ ist …",
  r"streng konvex.", [r"streng konkav.", r"weder konvex noch konkav.", r"konvex und konkav."],
  r"Hesse-Matrix $\begin{pmatrix}2&1\\1&2\end{pmatrix}$ mit $D_1=2>0$ und $D_2=4-1=3>0$: positiv definit, also ist $f$ streng konvex.",
  hessian(f,[x,y]).is_positive_definite)
Q("H:Totales Differential", r"Gegeben sei $f(x,y)=x^2y$. Schätzen Sie mit dem totalen Differential die Änderung von $f$, wenn man vom Punkt $(1,2)$ aus $x$ um $0{,}1$ erhöht und $y$ um $0{,}1$ senkt.",
  r"$df=0{,}3$", [r"$df=0{,}5$", r"$df=0{,}4$", r"$df=-0{,}3$"],
  r"$df=f_x\,dx+f_y\,dy=2xy\,dx+x^2\,dy=4\cdot0{,}1+1\cdot(-0{,}1)=0{,}3$.",
  (diff(x**2*y,x)*Rational(1,10)-diff(x**2*y,y)*Rational(1,10)).subs({x:1,y:2}) == Rational(3,10))
Q("G:Stetigkeit", r"Eine reelle Funktion $f$ ist an der Stelle $x_0$ ihres Definitionsbereichs stetig, wenn …",
  r"$\lim_{x\to x_0}f(x)$ existiert und gleich $f(x_0)$ ist.", [r"$\lim_{x\to x_0}f(x)$ existiert.", r"$f(x_0)$ definiert ist.", r"$\lim_{x\to x_0}\frac{f(x)-f(x_0)}{x-x_0}=0$ gilt."],
  r"Stetigkeit in $x_0$: Der Grenzwert existiert und stimmt mit dem Funktionswert überein. Dass der Grenzwert nur existiert oder $f(x_0)$ nur definiert ist, reicht nicht. Der letzte Ausdruck wäre eine Ableitung gleich null.")
schreiben(2)
