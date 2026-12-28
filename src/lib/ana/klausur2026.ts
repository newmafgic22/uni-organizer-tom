// Die echte Analysis-Klausur vom 17.12.2026 (HWS 2026/27, Ersttermin, Version B, Dozent Habermalz).
// Fragen, Antworten und Reihenfolge wie im Original, richtige Antworten aus der offiziellen Lösung.
// Die Erklärungen sind von Ace geschrieben und nachgerechnet (tests/anaKlausur2026.test.ts).
import type { ProbeAufgabe, ProbeKlausurFest } from "../gvwlProbeklausuren.ts";

export const ANA_2026_ID = "ana-2026-12-17";
export const ANA_2026_TITEL = "Analysis-Klausur 17.12.2026";
/** Platz in der Liste der festen Analysis-Klausuren (nach den Probeklausuren 1–5) */
export const ANA_2026_NR = 6;

/** Thema, Frage, vier Antworten in Originalreihenfolge, richtiger Buchstabe, Erklärung */
type Roh = [t: string, f: string, o: [string, string, string, string], r: "A" | "B" | "C" | "D", e: string];

const R = String.raw;
const ROH: Roh[] = [
  ["Optimierung ohne Nebenbedingungen · Globale Extrema", R`Betrachten Sie eine Funktion $f(x)$ auf einem Intervall $[a,b]$. Welche Aussage ist WAHR?`,
    ["Jedes globale Extremum ist auch ein lokales Extremum.", "Lokale Minima und Maxima müssen immer an den Randpunkten auftreten.", "Ein lokales Extremum ist auch immer ein globales Extremum.", "Jedes lokale Maximum hat immer den größten Funktionswert im gesamten Intervall."], "A",
    "Wer im ganzen Intervall den größten (oder kleinsten) Wert hat, hat ihn auch in seiner Umgebung. Umgekehrt gilt das nicht: Ein lokales Maximum kann an anderer Stelle übertroffen werden, und lokale Extrema können auch im Inneren liegen."],
  ["Mengen und Funktionen · Offene und kompakte Mengen", R`Die Menge $A=[-2,5]$ ist`,
    ["weder offen noch geschlossen.", "offen und unbeschränkt.", "offen und beschränkt.", "geschlossen und beschränkt."], "D",
    R`Beide Randpunkte $-2$ und $5$ gehören zur Menge, also ist sie geschlossen. Alle Werte liegen zwischen $-2$ und $5$, also ist sie beschränkt (zusammen: kompakt).`],
  ["Mengen und Funktionen · Randpunkte", R`Bestimmen Sie die Randpunkte der Menge $A=(-\infty,-2)\cup(-2,3]\cup(5,\infty)$.`,
    [R`$\{3,5\}$`, R`$\{-2,3,5\}$`, R`$\{-2,5\}$`, R`$\{-2,3\}$`], "B",
    R`In jeder Umgebung eines Randpunkts liegen Punkte aus $A$ und Punkte außerhalb von $A$. Das gilt für $3$ und $5$ und auch für $-2$: Der Punkt selbst fehlt in $A$, links und rechts davon liegt $A$.`],
  ["Handwerkszeug · Taylor-Approximation", R`Nehmen Sie an, Sie wollen $e^{\frac12}$ ohne Taschenrechner berechnen und nutzen dafür eine lineare Approximation um die Stelle $x_0=0$. Der Betrag des Approximationsfehlers ist dann`,
    [R`kleiner als $\frac1{10}$, aber größer als $\frac1{100}$.`, R`kleiner als $1$, aber größer als $\frac1{10}$.`, R`kleiner als $\frac1{100}$, aber größer als $\frac1{1000}$.`, R`größer als $1$.`], "B",
    R`Linear um $0$: $e^x\approx1+x$, also $e^{1/2}\approx1{,}5$. Der Fehler ist der Rest der Taylorreihe: $\frac{(1/2)^2}{2}+\frac{(1/2)^3}{6}+\dots=0{,}125+0{,}0208+\dots\approx0{,}149$. Schon der erste Term ist größer als $\frac1{10}$.`],
  ["Optimierung ohne Nebenbedingungen · Kritische Punkte", R`Die Anzahl der kritischen Punkte der Funktion $f(x)=\ln(x)+10x$ mit maximalem Definitionsbereich ist gleich`,
    ["3", "1", "2", "0"], "D",
    R`$f'(x)=\frac1x+10=0$ ergibt $x=-\frac1{10}$. Der Definitionsbereich ist aber $x>0$, dort ist $f'(x)>0$. Es gibt also keinen kritischen Punkt.`],
  ["Optimierung mit Nebenbedingungen · Lagrange", R`Bestimmen Sie den Betrag des Wertes von $\lambda$ am (existenten) globalen Maximum der Funktion $f(x,y)=xy$ unter der Nebenbedingung $4x+7y=200$ mittels der Methode der Lagrange-Multiplikatoren.`,
    [R`$\frac{20}7$`, R`$\frac{30}7$`, R`$\frac{25}7$`, R`$\frac{15}7$`], "C",
    R`$L=xy-\lambda(4x+7y-200)$. Aus $y=4\lambda$ und $x=7\lambda$ folgt in der Nebenbedingung $28\lambda+28\lambda=200$, also $\lambda=\frac{200}{56}=\frac{25}7$ (mit $x=25$, $y=\frac{100}7$).`],
  ["Grenzwerte und Stetigkeit · Ableitung als Grenzwert", R`Bestimmen Sie den Grenzwert $\lim_{x\to a}\frac{\ln x-\ln a}{x-a}$ mit $a>0$.`,
    [R`$-\frac1a$`, R`$\frac1a$`, "Der Grenzwert existiert nicht.", "$0$"], "B",
    R`Das ist der Differenzenquotient von $g(x)=\ln x$ an der Stelle $a$. Der Grenzwert ist die Ableitung $g'(a)=\frac1a$.`],
  ["Handwerkszeug · Totale Ableitung", R`Gegeben sei die Funktion $f(x,y)=x^2+y^2$ mit $x(t)=t$ und $y(t)=2t$. Dann ist die totale Ableitung $\frac{df}{dt}$ gleich`,
    ["$2x+2y$", "$x+2y$", "$2x+4y$", "$2x+8y$"], "C",
    R`Kettenregel: $\frac{df}{dt}=f_x\cdot x'(t)+f_y\cdot y'(t)=2x\cdot1+2y\cdot2=2x+4y$.`],
  ["Handwerkszeug · Determinante", R`Beim Vertauschen zweier Zeilen einer quadratischen $2\times2$-Matrix`,
    ["bleibt die Determinante immer unverändert.", R`wird die Determinante mit $-1$ multipliziert.`, "wird die Determinante quadriert.", "wird die Determinante immer 0."], "B",
    R`Aus $ad-bc$ wird nach dem Tausch $cb-da=-(ad-bc)$. Jeder Zeilentausch dreht das Vorzeichen der Determinante um.`],
  ["Grenzwerte und Stetigkeit · Ableitung als Grenzwert", R`Sei $a\neq0$. Bestimmen Sie den Grenzwert $\lim_{x\to a}\frac{x^2-a^2}{x-a}$.`,
    ["Der Grenzwert existiert nicht.", "$-2a$", "$0$", "$2a$"], "D",
    R`Dritte binomische Formel: $\frac{(x-a)(x+a)}{x-a}=x+a\to2a$. Das ist zugleich die Ableitung von $x^2$ an der Stelle $a$.`],
  ["Mengen und Funktionen · Injektiv und surjektiv", R`Gegeben sei die Funktion $f(x)=x^2+5$. Für welchen Definitionsbereich $D$ und Wertebereich $W$ ist die Funktion bijektiv?`,
    [R`$D=\mathbb{R}$ und $W=\mathbb{R}$`, R`$D=\mathbb{R}$ und $W=[5,\infty)$`, R`$D=[0,\infty)$ und $W=[5,\infty)$`, R`$D=[0,\infty)$ und $W=\mathbb{R}$`], "C",
    R`Injektiv ist $f$ erst auf $[0,\infty)$, denn auf $\mathbb{R}$ gilt $f(-1)=f(1)$. Surjektiv ist $f$ nur mit $W=[5,\infty)$, denn Werte unter $5$ kommen nie vor.`],
  ["Mengen und Funktionen · Offene und kompakte Mengen", R`Betrachten Sie die Menge $M=\{(x,y)\in\mathbb{R}^2: y\ge-x^2\}$. Welche der folgenden Aussagen ist WAHR?`,
    ["$M$ ist eine kompakte Menge.", "$M$ ist eine konvexe Menge.", "$f(x)=-x^2$ ist eine konvexe Funktion.", "$M$ ist eine geschlossene Menge."], "D",
    R`Wegen $\ge$ gehört der Rand $y=-x^2$ dazu, $M$ ist geschlossen. $M$ ist unbeschränkt, also nicht kompakt. $M$ ist nicht konvex: $(-1,-1)$ und $(1,-1)$ liegen in $M$, der Mittelpunkt $(0,-1)$ nicht. Und $-x^2$ ist konkav.`],
  ["Handwerkszeug · Definitheit", R`Gegeben ist die Matrix $A=\begin{pmatrix}2&-1&0\\-1&3&1\\0&1&2\end{pmatrix}$. Welche der folgenden Antwortmöglichkeiten über die Definitheit der Matrix ist WAHR?`,
    ["Die Matrix ist negativ definit.", "Die Matrix ist weder positiv noch negativ definit.", "Die Matrix ist positiv und negativ definit.", "Die Matrix ist positiv definit."], "D",
    R`Führende Hauptminoren: $D_1=2$, $D_2=2\cdot3-1=5$, $D_3=2(3\cdot2-1)+1\cdot(-1\cdot2-0)=10-2=8$. Alle sind positiv, also ist $A$ positiv definit.`],
  ["Handwerkszeug · Implizite Ableitung", R`Gegeben sei die Höhenlinie $x^3+y^3-6xy=0$. Bestimmen Sie die Gleichung der Tangente am Punkt $(3,3)$.`,
    ["$y-3=x-3$", "$y=3+x$", "$y=6-x$", "$y=6+x$"], "C",
    R`$\frac{dy}{dx}=-\frac{F_x}{F_y}=-\frac{3x^2-6y}{3y^2-6x}$. Im Punkt $(3,3)$: $-\frac{27-18}{27-18}=-1$. Tangente: $y-3=-(x-3)$, also $y=6-x$.`],
  ["Aussagenlogik · Äquivalenz", R`Welche Aussage ist logisch äquivalent zu $(A\Leftrightarrow B)$?`,
    [R`$A\Rightarrow B$`, R`$(A\lor B)\land(\neg A\lor\neg B)$`, R`$(A\land B)\lor(\neg A\land\neg B)$`, R`$(A\Rightarrow B)\lor(B\Rightarrow A)$`], "C",
    R`$A\Leftrightarrow B$ ist wahr, wenn beide wahr oder beide falsch sind, genau das sagt $(A\land B)\lor(\neg A\land\neg B)$. Antwort B ist das Gegenteil (entweder oder), Antwort D ist immer wahr.`],
  ["Handwerkszeug · Gradient", R`Gegeben sei die Funktion $f(x,y)=x^2+xy+y^2$. Der Gradientvektor im Punkt $(1,1)$ hat die Norm`,
    [R`$\sqrt{18}$`, "$6$", R`$\sqrt6$`, "$18$"], "A",
    R`$\nabla f=(2x+y,\;x+2y)$, im Punkt $(1,1)$ also $(3,3)$. Norm: $\sqrt{3^2+3^2}=\sqrt{18}$.`],
  ["Grenzwerte und Stetigkeit · Satz von Weierstraß", R`Welche der folgenden Funktionen erfüllt die Bedingungen für den Satz von Weierstraß?`,
    [R`$f(x)=\frac1x,\; x\in[-2,-1]\cup[1,3]$`, R`$f(x)=e^x,\; x\in(-\infty,4]$`, R`$f(x)=\ln(x),\; x\in[1,e)$`, R`$f(x)=x^2-4x+5,\; x\in[0,6)$`], "A",
    R`Weierstraß braucht eine stetige Funktion auf einer kompakten Menge. $[-2,-1]\cup[1,3]$ ist geschlossen und beschränkt, und $\frac1x$ ist dort stetig, weil die $0$ nicht dazugehört. $(-\infty,4]$ ist unbeschränkt, $[1,e)$ und $[0,6)$ sind nicht geschlossen.`],
  ["Grenzwerte und Stetigkeit · Differenzierbarkeit", R`Gegeben sei die Funktion $f(x)=|2x-6|$. Welche Aussage über $x_0=3$ ist WAHR?`,
    ["$f$ ist stetig und differenzierbar.", "$f$ ist stetig, aber nicht differenzierbar.", "$f$ ist an $x_0=3$ nicht definiert.", "$f$ ist differenzierbar, aber nicht stetig."], "B",
    R`Von beiden Seiten geht $f$ gegen $0=f(3)$, also stetig. Die Steigung springt aber von $-2$ auf $+2$ (Knick), also dort nicht differenzierbar.`],
  ["Grenzwerte und Stetigkeit · Stetigkeit", R`Für welches $c$ gilt $\lim_{x\to2}f(x)=f(2)$? $f(x)=\begin{cases}7x-10c,&x<2\\2c+2x,&x\ge2\end{cases}$`,
    [R`$\frac65$`, R`$\frac34$`, R`$\frac56$`, R`$\frac43$`], "C",
    R`Beide Stücke müssen bei $x=2$ gleich sein: $14-10c=2c+4$, also $12c=10$ und $c=\frac56$.`],
  ["Mengen und Funktionen · Konvexe Mengen", R`Welche der folgenden Mengen ist NICHT konvex?`,
    ["$[7,19]$", R`$(5,7)\cup[7,19)$`, R`$(5,7)\cup(7,19)$`, R`$\mathbb{R}$`], "C",
    R`Bei $(5,7)\cup(7,19)$ fehlt die $7$, die Strecke von $6$ nach $8$ verlässt also die Menge. $(5,7)\cup[7,19)$ ist dagegen einfach das Intervall $(5,19)$ und damit konvex.`],
  ["Grenzwerte und Stetigkeit · Differenzierbarkeit", R`Welche der folgenden Funktionen ist nicht auf ihrem gesamten Definitionsbereich differenzierbar?`,
    [R`$f(x)=\frac{x^2-1}{x^3-1}$`, "$f(x)=|x-4|$", "$f(x)=|x^2|$", "$f(x)=e^{3x+x^5}$"], "B",
    R`$|x-4|$ hat bei $x=4$ einen Knick. $\frac{x^2-1}{x^3-1}$ ist bei $x=1$ gar nicht definiert, auf dem Definitionsbereich aber differenzierbar. $|x^2|=x^2$ hat keinen Knick, und $e^{3x+x^5}$ ist überall differenzierbar.`],
  ["Optimierung ohne Nebenbedingungen · Bedingung zweiter Ordnung", R`Sei $(x^*,y^*)$ eine stationäre Stelle einer zweimal differenzierbaren Funktion. Welche der folgenden Aussagen ist WAHR?`,
    [R`Ist die Hessematrix nicht positiv definit, so kann $(x^*,y^*)$ kein striktes lokales Minimum sein.`, R`Ist die Hessematrix an $(x^*,y^*)$ positiv definit, so ist $(x^*,y^*)$ ein striktes lokales Minimum.`, R`Ist $f_{xx}(x^*,y^*)>0$, so liegt notwendigerweise ein striktes lokales Minimum vor.`, R`Ist die Determinante der Hessematrix positiv, so liegt notwendigerweise ein striktes lokales Minimum vor.`], "B",
    R`Positiv definit ist hinreichend, aber nicht notwendig: $x^4+y^4$ hat in $(0,0)$ ein striktes Minimum, obwohl die Hessematrix dort null ist (A falsch). $f_{xx}>0$ allein reicht nicht, es könnte ein Sattelpunkt sein (C). Eine positive Determinante gibt es auch bei einem Maximum (D).`],
  ["Handwerkszeug · Partielle Ableitungen", R`Die Funktion $f:\mathbb{R}^2\to\mathbb{R}$ sei zweimal differenzierbar. Ihre Hessematrix lautet $H_f(x,y)=\begin{pmatrix}6xy+2y^2&?\\3x^2+4xy&2x^2+6y\end{pmatrix}$. Bestimmen Sie die fehlende gemischte partielle Ableitung $f_{xy}(x,y)$.`,
    ["$2x^2+6y$", "$3x^2+4xy$", "$3x^2+2xy$", "$6xy+2y^2$"], "B",
    R`Die Hessematrix ist symmetrisch (Satz von Schwarz): $f_{xy}=f_{yx}=3x^2+4xy$. Es passt auch zur Funktion $f=x^3y+x^2y^2+y^3$.`],
  ["Mengen und Funktionen · Kartesisches Produkt", R`Gegeben seien die Mengen $A=\{1,2,3\}$ und $B=\{x,y,z\}$. Was ist ein Element des kartesischen Produkts $B\times A$?`,
    ["$(y,2)$", "$(1,z)$", "$(3,y)$", "$(x,y)$"], "A",
    R`Bei $B\times A$ kommt zuerst ein Element aus $B$, dann eines aus $A$. Das passt nur bei $(y,2)$. $(1,z)$ und $(3,y)$ liegen in $A\times B$, $(x,y)$ in $B\times B$.`],
  ["Optimierung ohne Nebenbedingungen · Konvex und konkav", R`Gegeben sei $f(x)$ mit $f''(x)<0$ für alle $x\in D=(a,b)$. Welche Aussage ist WAHR?`,
    ["$2f(x)$ ist streng konkav.", "$f(x)+x^2$ ist stets streng konkav.", "$-f(x)$ ist streng konkav.", "$f(x)^2$ ist stets streng konkav."], "A",
    R`$(2f)''=2f''<0$, also streng konkav. $(f+x^2)''=f''+2$ kann positiv sein, $(-f)''=-f''>0$ ist streng konvex, und $f(x)^2$ kann konvex sein (z. B. $f=-x^2$, dann $f^2=x^4$).`],
];

export const ANA_KLAUSUR_2026: ProbeAufgabe[] = ROH.map(([t, f, o, r, e]) => ({ t, f, o: [...o], r: "ABCD".indexOf(r), e }));

/** Als feste Klausur (Probeklausur, Prüfungs-Simulation, Altklausuren üben, Fach-Suche) */
export const ANA_KLAUSUR_2026_FEST: ProbeKlausurFest = { nr: ANA_2026_NR, titel: "Echte Klausur 17.12.2026", aufgaben: ANA_KLAUSUR_2026 };
