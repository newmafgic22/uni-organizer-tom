from basis import *
f = 3 + x**2/4 + y**2/9; P = {x:2,y:3}
Q("H:Tangentialebene", r"Gegeben sei die Funktion $f(x,y)=3+\frac{x^2}{4}+\frac{y^2}{9}$. Bestimmen Sie die Tangentialebene im Punkt $(2,3)$.",
  r"$z=x+\frac23y+1$", [r"$z=x+\frac23y+5$", r"$z=\frac12x+\frac29y+1$", r"$z=x+\frac23y-1$"],
  r"$f(2,3)=3+1+1=5$, $f_x=\frac x2=1$, $f_y=\frac{2y}{9}=\frac23$. Also $z=5+(x-2)+\frac23(y-3)=x+\frac23y+1$.",
  eq(f.subs(P)+diff(f,x).subs(P)*(x-2)+diff(f,y).subs(P)*(y-3), x+Rational(2,3)*y+1))
Q("L:Rechenregeln der Logik", r"Welche Aussage ist logisch äquivalent zu $\neg(A\wedge B)$?",
  r"$\neg A\vee\neg B$", [r"$\neg A\wedge\neg B$", r"$A\vee B$", r"$\neg A\Rightarrow B$"],
  r"Regel von De Morgan: Die Verneinung von „A und B“ ist „nicht A oder nicht B“. Schon wenn eine der beiden Aussagen falsch ist, ist $A\wedge B$ falsch.")
Q("G:Grenzwert", r"Bestimmen Sie den funktionalen Grenzwert $\lim_{x\to y}\frac{x^2-xy}{x-y}$.",
  r"$y$", [r"$2y$", r"$0$", r"Der Grenzwert existiert nicht."],
  r"Ausklammern: $\frac{x(x-y)}{x-y}=x$, und für $x\to y$ geht das gegen $y$.",
  limit((x**2-x*y)/(x-y), x, y) == y)
L = x + y - lam*(x**2+y**2-8)
sol = solve([diff(L,x),diff(L,y),x**2+y**2-8],[x,y,lam],dict=True)
Q("N:Lagrange", r"Maximieren Sie $f(x,y)=x+y$ unter der Nebenbedingung $x^2+y^2=8$. Wie groß ist der maximale Funktionswert?",
  r"$4$", [r"$8$", r"$2\sqrt2$", r"$2$"],
  r"Lagrange: $1=2\lambda x$ und $1=2\lambda y$, also $x=y$. Einsetzen: $2x^2=8$, $x=\pm2$. Das Maximum liegt bei $(2,2)$ mit $f=4$ (bei $(-2,-2)$ liegt das Minimum $-4$).",
  max((x+y).subs(s_) for s_ in sol) == 4)
Q("M:Wertemenge", r"Gegeben sei $f(x)=2x+1$ mit Definitionsbereich $D=(0,1)\cup(1,2)$. Die Wertemenge von $f$ ist",
  r"$(1,3)\cup(3,5)$", [r"$(1,5)$", r"$[1,5]$", r"$(0,2)\cup(2,4)$"],
  r"$f$ ist streng wachsend: $(0,1)$ wird auf $(1,3)$ abgebildet, $(1,2)$ auf $(3,5)$. Der Wert $3=f(1)$ wird nicht angenommen, weil $1\notin D$.")
Q("G:Stetigkeit", r"Gegeben sei $f(x)=\frac{x^2-4}{x-2}$ für $x\ne2$ und $f(2)=a$. Für welches $a$ ist $f$ an der Stelle $x=2$ stetig?",
  r"$a=4$", [r"$a=2$", r"$a=0$", r"Für kein $a$, weil der Nenner null wird."],
  r"Für $x\ne2$ ist $f(x)=\frac{(x-2)(x+2)}{x-2}=x+2$, der Grenzwert für $x\to2$ ist also $4$. Stetig ist $f$ genau dann, wenn $f(2)=a=4$.",
  limit((x**2-4)/(x-2), x, 2) == 4)
Q("G:Definition der Ableitung", r"Welcher der folgenden Ausdrücke ist die Definition der Ableitung von $f$ an der Stelle $x_0$?",
  r"$\lim_{h\to0}\frac{f(x_0+h)-f(x_0)}{h}$", [r"$\lim_{h\to0}\frac{f(x_0+h)-f(x_0)}{x_0}$", r"$\lim_{h\to0}\bigl(f(x_0+h)-f(x_0)\bigr)$", r"$\frac{f(x_0+h)-f(x_0)}{h}$"],
  r"Die Ableitung ist der Grenzwert des Differenzenquotienten für $h\to0$. Ohne Grenzwert ist es nur die Steigung einer Sekante, ohne Division durch $h$ ist es die Stetigkeitsbedingung.")
Q("M:Offene und geschlossene Mengen", r"Die Menge $M=\{(x,y)\in\mathbb{R}^2: 1\le x^2+y^2<4\}$ ist …",
  r"weder offen noch geschlossen.", [r"offen.", r"geschlossen.", r"kompakt."],
  r"Der innere Rand ($x^2+y^2=1$) gehört zu $M$, also ist $M$ nicht offen. Der äußere Rand ($x^2+y^2=4$) gehört nicht zu $M$, also ist $M$ nicht geschlossen und damit auch nicht kompakt.")
A = Matrix([[1,2,0],[0,1,3],[2,0,1]])
Q("H:Determinante", r"Betrachten Sie die Matrix $A=\begin{pmatrix}1&2&0\\0&1&3\\2&0&1\end{pmatrix}$. Die Determinante von $A$ ist gleich",
  r"$13$", [r"$1$", r"$-11$", r"$7$"],
  r"Entwicklung nach der ersten Zeile: $1\cdot(1\cdot1-3\cdot0)-2\cdot(0\cdot1-3\cdot2)+0=1+12=13$.",
  A.det() == 13)
f = x**3 - 2*x**2*y + y**2
Q("H:Partielle Ableitungen", r"Bestimmen Sie die partielle Ableitung erster Ordnung nach $x$ der Funktion $f(x,y)=x^3-2x^2y+y^2$.",
  r"$3x^2-4xy$", [r"$3x^2-4xy+2y$", r"$3x^2-2x^2$", r"$-2x^2+2y$"],
  r"Beim Ableiten nach $x$ ist $y$ eine Konstante: $3x^2-2\cdot2x\cdot y+0=3x^2-4xy$. Der Ausdruck $-2x^2+2y$ wäre $f_y$.",
  eq(diff(f,x), 3*x**2-4*x*y))
F = exp(x*y) + x - 2
Q("H:Implizite Ableitung", r"Gegeben sei die Gleichung $e^{xy}+x=2$. Bestimmen Sie die Steigung $\frac{dy}{dx}$ im Punkt $(1,0)$.",
  r"$-1$", [r"$1$", r"$0$", r"$-2$"],
  r"$F(x,y)=e^{xy}+x-2$ mit $F_x=ye^{xy}+1=1$ und $F_y=xe^{xy}=1$ im Punkt $(1,0)$. Also $\frac{dy}{dx}=-\frac{F_x}{F_y}=-1$.",
  F.subs({x:1,y:0}) == 0, (-diff(F,x)/diff(F,y)).subs({x:1,y:0}) == -1)
Q("H:Gradient", r"Gegeben sei eine differenzierbare Funktion $f(x,y)$. Welche Aussage über den Gradienten ist WAHR?",
  r"Er zeigt in die Richtung des steilsten Anstiegs und steht senkrecht auf der Höhenlinie.", [r"Er zeigt entlang der Höhenlinie.", r"Er ist eine Zahl, nämlich die Summe der partiellen Ableitungen.", r"Er zeigt in die Richtung des steilsten Abstiegs."],
  r"Der Gradient $\nabla f=(f_x,f_y)$ ist ein Vektor. Er zeigt in die Richtung des stärksten Anstiegs von $f$ und steht senkrecht auf der Höhenlinie durch den Punkt.")
f = x**2 - y**2
Q("O:Sattelpunkt", r"Die Funktion $f(x,y)=x^2-y^2$ hat im Punkt $(0,0)$ …",
  r"einen Sattelpunkt.", [r"ein lokales Minimum.", r"ein lokales Maximum.", r"keine stationäre Stelle."],
  r"$(0,0)$ ist stationär ($f_x=2x$, $f_y=-2y$). Die Hesse-Matrix $\begin{pmatrix}2&0\\0&-2\end{pmatrix}$ hat Determinante $-4<0$, ist also indefinit: Sattelpunkt.",
  hessian(f,[x,y]).det() == -4)
f = x**3 + y**3 - 3*x*y
H = hessian(f,[x,y]).subs({x:1,y:1})
Q("O:Bedingung zweiter Ordnung", r"Die Funktion $f(x,y)=x^3+y^3-3xy$ hat die stationären Stellen $(0,0)$ und $(1,1)$. Im Punkt $(1,1)$ liegt …",
  r"ein lokales Minimum.", [r"ein lokales Maximum.", r"ein Sattelpunkt.", r"ein globales Maximum."],
  r"Hesse-Matrix: $\begin{pmatrix}6x&-3\\-3&6y\end{pmatrix}$, in $(1,1)$ also $\begin{pmatrix}6&-3\\-3&6\end{pmatrix}$ mit $D_1=6>0$ und $D_2=36-9=27>0$: positiv definit, lokales Minimum. (In $(0,0)$ ist $D_2=-9<0$: Sattelpunkt.)",
  [diff(f,v).subs({x:1,y:1}) for v in (x,y)] == [0,0], H.is_positive_definite, H.det() == 27)
Q("H:Taylor-Approximation", r"Bestimmen Sie die quadratische Approximation der Funktion $f(x)=\ln(1+x)$ um die Stelle $x_0=0$.",
  r"$x-\frac12x^2$", [r"$x+\frac12x^2$", r"$1+x-\frac12x^2$", r"$x-x^2$"],
  r"$f(0)=0$, $f'(x)=\frac1{1+x}$, $f'(0)=1$, $f''(x)=-\frac1{(1+x)^2}$, $f''(0)=-1$. Also $f(x)\approx0+x-\frac12x^2$.",
  series(log(1+x),x,0,3).removeO() == x-x**2/2)
Q("G:Grenzwert im Unendlichen", r"Bestimmen Sie $\lim_{x\to\infty}\frac{3x^2+2x}{x^2-5}$.",
  r"$3$", [r"$\infty$", r"$0$", r"$-\frac25$"],
  r"Zähler und Nenner durch $x^2$ teilen: $\frac{3+\frac2x}{1-\frac5{x^2}}\to\frac31=3$.",
  limit((3*x**2+2*x)/(x**2-5), x, oo) == 3)
Q("M:Bijektive Funktionen", r"Die Funktion $f(x)=x^2$ mit Definitionsbereich $[0,\infty)$ und Wertebereich $[0,\infty)$ ist …",
  r"bijektiv.", [r"injektiv, aber nicht surjektiv.", r"surjektiv, aber nicht injektiv.", r"weder injektiv noch surjektiv."],
  r"Auf $[0,\infty)$ ist $x^2$ streng wachsend (injektiv) und erreicht jeden Wert in $[0,\infty)$ (surjektiv). Die Umkehrfunktion ist $\sqrt y$. Mit Definitionsbereich $\mathbb{R}$ wäre sie nicht injektiv.")
ft = (x*y).subs({x:t**2, y:exp(t)})
Q("H:Totale Ableitung", r"Gegeben sei $f(x,y)=xy$ mit $x(t)=t^2$ und $y(t)=e^t$. Bestimmen Sie die totale Ableitung $\frac{df}{dt}$.",
  r"$te^t(2+t)$", [r"$2te^t$", r"$t^2e^t$", r"$e^t(2+t)$"],
  r"$\frac{df}{dt}=f_x\cdot x'(t)+f_y\cdot y'(t)=y\cdot2t+x\cdot e^t=2te^t+t^2e^t=te^t(2+t)$.",
  eq(diff(ft,t), t*exp(t)*(2+t)))
f = sqrt(x)*y**Rational(1,4)
xp, yp, tp = symbols("xp yp tp", positive=True)
Q("H:Homogenität", r"Die Funktion $f(x,y)=x^{1/2}\,y^{1/4}$ (mit $x,y>0$) ist homogen vom Grad",
  r"$\frac34$", [r"$\frac18$", r"$1$", r"$\frac12$"],
  r"$f(tx,ty)=t^{1/2}x^{1/2}\,t^{1/4}y^{1/4}=t^{3/4}f(x,y)$. Bei Cobb-Douglas-Funktionen ist der Grad die Summe der Exponenten.",
  eq(sqrt(tp*xp)*(tp*yp)**Rational(1,4), tp**Rational(3,4)*sqrt(xp)*yp**Rational(1,4)))
Q("O:Existenz von Extrema", r"Betrachten Sie die Funktion $f(x)=x$ auf dem offenen Intervall $(0,1)$. Welche Aussage ist WAHR?",
  r"$f$ besitzt weder ein globales Maximum noch ein globales Minimum.", [r"$f$ besitzt ein globales Maximum bei $x=1$.", r"$f$ besitzt ein globales Minimum bei $x=0$, aber kein Maximum.", r"Nach dem Satz von Weierstraß besitzt $f$ ein globales Maximum und Minimum."],
  r"Die Randpunkte $0$ und $1$ gehören nicht zum Intervall, die Werte $0$ und $1$ werden nie erreicht. Weierstraß greift nicht, weil $(0,1)$ nicht kompakt ist.")
Q("L:Quantoren", r"Wie lautet die Verneinung der Aussage „Für alle $x\in M$ gilt $P(x)$“?",
  r"Es gibt ein $x\in M$, für das $P(x)$ nicht gilt.", [r"Für alle $x\in M$ gilt $P(x)$ nicht.", r"Es gibt ein $x\in M$, für das $P(x)$ gilt.", r"Für kein $x\in M$ gilt $P(x)$."],
  r"Eine Allaussage wird durch ein einziges Gegenbeispiel widerlegt: $\neg(\forall x: P(x))\Leftrightarrow\exists x:\neg P(x)$. „Für alle gilt es nicht“ wäre viel stärker.")
Q("M:Euklidischer Abstand", r"Wie groß ist der Abstand zwischen den Punkten $(1,2)$ und $(4,6)$ im $\mathbb{R}^2$?",
  r"$5$", [r"$7$", r"$\sqrt7$", r"$25$"],
  r"$\sqrt{(4-1)^2+(6-2)^2}=\sqrt{9+16}=5$.",
  sqrt((4-1)**2+(6-2)**2) == 5)
Q("O:Bedingungen für Extrema", r"Sei $f$ zweimal differenzierbar mit $f'(x_0)=0$ und $f''(x_0)<0$. Welche Aussage ist dann stets WAHR?",
  r"$f$ hat in $x_0$ ein lokales Maximum.", [r"$f$ hat in $x_0$ ein lokales Minimum.", r"$f$ hat in $x_0$ ein globales Maximum.", r"$f$ ist auf dem ganzen Definitionsbereich konkav."],
  r"$f'(x_0)=0$ und $f''(x_0)<0$ sind hinreichend für ein lokales Maximum. Über ein globales Maximum oder die Krümmung an anderen Stellen sagt das nichts.")
Q("N:Bedeutung von λ", r"Bei der Maximierung von $f(x,y)$ unter der Nebenbedingung $g(x,y)=c$ gibt der Lagrange-Multiplikator $\lambda$ im Optimum näherungsweise an, …",
  r"um wie viel sich der optimale Zielfunktionswert ändert, wenn $c$ um eine Einheit steigt.", [r"wie groß der optimale Zielfunktionswert ist.", r"um wie viel sich $x$ ändert, wenn $y$ um eine Einheit steigt.", r"wie stark die Nebenbedingung verletzt ist."],
  r"$\lambda$ ist der Schattenpreis der Nebenbedingung: $\lambda\approx\frac{\Delta f^*}{\Delta c}$. Wird die Nebenbedingung um eine Einheit gelockert, ändert sich der optimale Wert ungefähr um $\lambda$.")
Q("H:Lineare Approximation", r"Schätzen Sie $\sqrt{4{,}1}$ mit der linearen Approximation von $f(x)=\sqrt x$ an der Stelle $x_0=4$.",
  r"$2{,}025$", [r"$2{,}05$", r"$2{,}1$", r"$2{,}0125$"],
  r"$f(4)=2$, $f'(4)=\frac{1}{2\sqrt4}=\frac14$. Also $\sqrt{4{,}1}\approx2+\frac14\cdot0{,}1=2{,}025$.",
  2 + Rational(1,4)*Rational(1,10) == Rational(2025,1000))
schreiben(3)
