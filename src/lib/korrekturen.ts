// Von Hand geprüfte Korrekturen am Lernmaterial in der Datenbank (Abgleich mit den offiziellen Lösungen, 28.12.2026).
// Ausgeführt über den Lernlauf mit modus=korrigieren (Lernlauf-Route, Aktion "korrigieren").
// Jede Korrektur greift nur, solange der alte Text noch dasteht: mehrfaches Ausführen ändert nichts mehr.
// Anzahl und Reihenfolge der Fragen bleiben immer gleich, sonst passen die gespeicherten Antworten nicht mehr.
import type { Aufgabe, KatalogFrage } from "./lernen.ts";

type Ort = { fach: RegExp; titel: string };
/** Textstelle in Zusammenfassung, Fragen, Übungsaufgaben und Karteikarten ersetzen (mit nr nur in dieser Frage) */
type Text = Ort & { nr?: number; alt: string; neu: string };
/** Felder einer Frage neu setzen, wenn `wenn` noch darin steht */
type Frage = Ort & { nr: number; wenn: string; felder: Partial<KatalogFrage> };
/** Textstelle in Formelsammlung und Spickzettel eines Fachs ersetzen */
type FachText = { fach: RegExp; alt: string; neu: string };
/** Thema umbenennen, wenn eine seiner Fragen `wenn` enthält */
type Titel = Ort & { wenn: string; neuerTitel: string };

export type KorrekturThema = {
  kurs: string;
  titel: string;
  zusammenfassung: string | null;
  katalog: KatalogFrage[] | null;
  aufgaben?: Aufgabe[] | null;
  karten?: { vorne: string; hinten: string }[] | null;
};

const ANA = /analysis/i;
const QM = /quantitative methoden/i;
const R = String.raw;

const TEXTE: Text[] = [
  // Analysis
  { fach: ANA, titel: "Einführung", alt: "−x³ hat Ableitung −6x", neu: "−x³ hat die zweite Ableitung −6x" },
  {
    fach: ANA, titel: "Einführung",
    alt: "„(x*,y*,λ*) maximiert L ⇒ maximiert f“ ist nicht allgemein richtig (L-Stationarität ≠ Maximum von L; Sattelpunkt).",
    neu: "Dagegen ist „(x*,y*,λ*) maximiert L ⇒ (x*,y*) maximiert f unter der Nebenbedingung“ laut offizieller Lösung WAHR.",
  },
  {
    fach: ANA, titel: "Einführung",
    alt: "Die Altklausuren (2020/21) zeigen:",
    neu: "90 Minuten, je Aufgabe genau 1 von 4 Antworten richtig, 1 Punkt je Aufgabe, keine Minuspunkte. Sicher bestanden ab 13 Punkten. Die Altklausuren und die echte Klausur vom 17.12.2026 zeigen:",
  },
  {
    fach: ANA, titel: "Foliensatz 0 – Aussagenlogik",
    alt: "Über das Format der aktuellen Klausur ist nichts bekannt; die Altklausuren sind der beste Hinweis.",
    neu: "Auch die echte Klausur vom 17.12.2026 hatte genau dieses Format (25 Aufgaben, 4 Antworten, 1 richtig) mit einer Aufgabe zur Aussagenlogik: der Äquivalenz A ⇔ B.",
  },
  { fach: ANA, titel: "Foliensatz 4 – Multivariate Optimierung ohne Nebenbedingungen", alt: "f(6)≈21,18", neu: "f(6)≈21,19" },
  { fach: ANA, titel: "Foliensatz 5 – Optimierung mit Gleichungsnebenbedingungen", alt: "(der Folien-Fall ist a = b = ½)", neu: "(der Folien-Fall ist a = b = 1)" },
  {
    fach: ANA, titel: "Foliensatz 5 – Optimierung mit Gleichungsnebenbedingungen",
    alt: "- **Falsch:** „Wenn (x*,y*,λ*) die Lagrange-Funktion maximiert, maximiert er auch die Zielfunktion.“ Der stationäre Punkt von L ist in der Regel ein Sattelpunkt, nicht unbedingt ein Maximum von L.",
    neu: "- **Wahr (offizielle Lösung):** „Wenn (x*,y*,λ*) die Lagrange-Funktion maximiert, maximiert er auch die Zielfunktion“ (unter der Nebenbedingung). Achtung, umgekehrt gilt es nicht: Der stationäre Punkt von L ist oft ein Sattelpunkt von L.",
  },
  { fach: ANA, titel: "Altklausur HWS 2022 T1 (Dez. 2022)", alt: "2022 T1 (15.12.2021)", neu: "2022 T1 (Dez. 2022)" },
  // QM: Schaufenster, richtig ist 380 mit den Produkten 2, 3, 4 und 8
  {
    fach: QM, titel: "Woche 6  Übung & Tutorium",
    alt: R`Rechenbeispiel: Mit $x_5=x_7=0$ ist $x_3=x_4=x_6=x_8=1$ zulässig: Rot $=3 \ge 2$; Breite $2+4+2+1=9 \le 10$; Winter $4\cdot 2 = 8 \ge 4$. Gewinn $50+140+80+90 = 360$. Produkt 1 oder 2 würde die Breite sprengen (11 bzw. 12 m). Das ist die optimale Lösung (eigene Nachrechnung).`,
    neu: R`Rechenbeispiel: Mit $x_5=x_7=0$ ist $x_2=x_3=x_4=x_8=1$ optimal: Rot $=2 \ge 2$ (Produkte 3 und 8); Breite $3+2+4+1=10 \le 10$; Winter $4\cdot 1 = 4 \ge 4$. Gewinn $100+50+140+90 = 380$. Zum Vergleich: Mit Produkt 6 statt 2 ist die Breite nur $9$, der Gewinn aber auch nur $50+140+80+90=360$.`,
  },
  // Übungsaufgaben und Karteikarten
  { fach: ANA, titel: "Foliensatz 4 – Multivariate Optimierung ohne Nebenbedingungen", alt: "f(6)=16√6−18≈21,18", neu: "f(6)=16√6−18≈21,19" },
  {
    fach: QM, titel: "Woche 6  Übung & Tutorium",
    alt: R`(b) $x_3=x_4=x_6=x_8=1$, Gewinn 360.`,
    neu: R`(b) $x_2=x_3=x_4=x_8=1$, alle anderen 0, Gewinn 380.`,
  },
  {
    fach: QM, titel: "Woche 6  Übung & Tutorium",
    alt: R`Rote Produkte 6 und 8 ergänzen: Breite 9, Gewinn $190+170=360$`,
    neu: R`Es bleiben 4 m und mindestens ein weiteres rotes Produkt. Produkt 8 (1 m, Gewinn 90) dazu: Breite 7, Gewinn $280$`,
  },
  {
    fach: QM, titel: "Woche 6  Übung & Tutorium",
    alt: R`Produkt 1 (+2 m) oder 2 (+3 m) überschreitet 10 m; Winteranteil $2/4$ ok`,
    neu: R`Für die letzten 3 m passt nur eines der Produkte 1 (70), 2 (100) oder 6 (80): Produkt 2 bringt am meisten. Breite 10, Gewinn $280+100=380$. Winteranteil $1/4$ ok, rot: 3 und 8 ok`,
  },
  {
    fach: QM, titel: "Woche 4  Übung & Tutorium",
    alt: R`$f=2x-3$ auf $[0,5]$: $x^*=5$, Wert 7 bzw. $-7$`,
    neu: R`$f=2x-3$ auf $[0,5]$: $x^*=0$, Wert $-3$ bzw. $3$`,
  },
];

const FRAGEN: Frage[] = [
  {
    fach: ANA, titel: "Foliensatz 5 – Optimierung mit Gleichungsnebenbedingungen", nr: 15, wenn: "Maximierung von L bedeutet Maximierung von f",
    felder: {
      frage: "Welche Aussage zur Optimierung von f(x,y) u.d.N. g(x,y) = c mit der Lagrange-Methode ist FALSCH?",
      antwort: "Falsch ist: „Zielfunktion und Nebenbedingung haben an stationären Stellen von L den gleichen Funktionswert.“ Gleich sind nur die Steigungen der Höhenlinien.",
      optionen: [
        { text: "An stationären Stellen von L ist die Steigung der Höhenlinie von f gleich der der Nebenbedingung.", richtig: false, erklaerung: "Das ist wahr (fx/fy = gx/gy), also nicht die gesuchte falsche Aussage." },
        { text: "Zielfunktion und Nebenbedingung haben an stationären Stellen von L den gleichen Funktionswert.", richtig: true, erklaerung: "Das ist die falsche Aussage: Gleich sind die Steigungen der Höhenlinien, nicht die Funktionswerte." },
        { text: "Wenn (x*,y*,λ*) L maximiert, maximiert (x*,y*) auch f unter der Nebenbedingung.", richtig: false, erklaerung: "Das ist wahr: Auf der Nebenbedingung ist g − c = 0, dort sind L und f gleich groß." },
        { text: "Die partiellen Ableitungen von f sind an stationären Stellen von L in der Regel nicht null.", richtig: false, erklaerung: "Das ist wahr: fx = λ·gx ist im Allgemeinen nicht null." },
      ],
    },
  },
  {
    // Aufgabe wurde vom Dozenten gestrichen (drei Antworten stimmen): umgedreht gefragt ist sie eindeutig
    fach: ANA, titel: "Altklausur HWS 2022 T1 (Dez. 2022)", nr: 4, wenn: "die offiziell markierte Lösung C ist inhaltlich falsch",
    felder: {
      frage: R`Gegeben sei die wahre Implikation $A \Longrightarrow B$. Welche der folgenden Aussagen folgt daraus NICHT?`,
      antwort: R`$B$ ist hinreichend für $A$: Das wäre die Umkehrung $B\Rightarrow A$, und die folgt nicht. (Im Original stand „WAHR“, dann stimmen aber drei Antworten. Der Dozent hat die Aufgabe deshalb gestrichen, hier ist sie umgedreht gefragt.)`,
      optionen: [
        { text: R`$B$ ist eine notwendige Bedingung für $A$.`, richtig: false, erklaerung: R`Folgt: $A\Rightarrow B$ heißt genau, dass $B$ notwendig für $A$ ist.` },
        { text: R`Die Implikation $\neg B \Longrightarrow \neg A$ ist auch wahr.`, richtig: false, erklaerung: "Folgt: Die Kontraposition ist äquivalent zur Implikation." },
        { text: R`$B$ ist eine hinreichende Bedingung für $A$.`, richtig: true, erklaerung: R`Folgt nicht: Das wäre $B\Rightarrow A$.` },
        { text: R`$A$ ist eine hinreichende Bedingung für $A$.`, richtig: false, erklaerung: R`Immer wahr ($A\Rightarrow A$).` },
      ],
    },
  },
  {
    fach: ANA, titel: "Altklausur HWS 2022 T1 (Dez. 2022)", nr: 5, wenn: "Optionen: A.",
    felder: {
      frage: "Bestimmen Sie die Gleichung der Tangentialebene der Funktion $f(x,y)=x^2y-3y$ am Punkt $(1,2)$.",
      antwort: "$z=-4+4(x-1)-2(y-2)$. (Im Original stand in Antwort A die Konstante $-5$, ein Druckfehler. Der Dozent hat die Aufgabe deshalb gestrichen, hier ist die Zahl korrigiert.)",
      optionen: [
        { text: "$z=-4+4(x-1)-2(y-2)$", richtig: true, erklaerung: "Richtig: $f(1,2)=-4$, $f_x(1,2)=4$, $f_y(1,2)=-2$." },
        { text: "$z=1-2(x-1)-4(y-2)$", richtig: false, erklaerung: "Falsch: Funktionswert und beide Steigungen stimmen nicht." },
        { text: "$z=10+4(x-2)+2(y-1)$", richtig: false, erklaerung: "Falsch: Das wäre eine Ebene am Punkt $(2,1)$ statt $(1,2)$." },
        { text: "$z=4-5(x-1)+2(y-2)$", richtig: false, erklaerung: "Falsch: $f(1,2)$ ist $-4$, nicht $4$, und die Steigungen stimmen nicht." },
      ],
      schritte: [
        R`Funktionswert: $f(1,2)=1\cdot2-3\cdot2=-4$.`,
        R`$f_x=2xy\Rightarrow f_x(1,2)=4$.`,
        R`$f_y=x^2-3\Rightarrow f_y(1,2)=-2$.`,
        "Einsetzen: $z=-4+4(x-1)-2(y-2)$.",
      ],
    },
  },
  {
    // Intervalle sind im Original rechts offen: nur B passt, die Aufgabe ist eindeutig
    fach: ANA, titel: "Altklausur 2026", nr: 14, wenn: "die Aufgabe ist daher nicht eindeutig",
    felder: {
      antwort: R`B: $f(x)=\frac1x$ auf $[-2,-1]\cup[1,3]$. Weierstraß braucht eine stetige Funktion auf einer kompakten (geschlossenen und beschränkten) Menge.`,
      optionen: [
        { text: R`$f(x)=x^2-4x+5,\ x\in[0,6)$`, richtig: false, erklaerung: "Das Intervall ist rechts offen, also nicht geschlossen und nicht kompakt." },
        { text: R`$f(x)=\frac1x,\ x\in[-2,-1]\cup[1,3]$`, richtig: true, erklaerung: "Stetig auf einer kompakten Menge, die Stelle $x=0$ gehört nicht dazu." },
        { text: R`$f(x)=e^x,\ x\in(-\infty,4]$`, richtig: false, erklaerung: "Nicht beschränkt, also nicht kompakt." },
        { text: R`$f(x)=\ln(x),\ x\in[1,e)$`, richtig: false, erklaerung: "Das Intervall ist rechts offen, also nicht geschlossen und nicht kompakt." },
      ],
    },
  },
  {
    fach: QM, titel: "Woche 6  Übung & Tutorium", nr: 26, wenn: "$360$",
    felder: {
      tipp: "3 und 4 kommen zusammen (6 m). Was passt in die restlichen 4 m, bringt ein zweites rotes Produkt und den meisten Gewinn?",
      antwort: "$x_2=x_3=x_4=x_8=1$, Gewinn $380$ (in 1.000 €), Breite 10 m.",
      schritte: [
        "3 und 4 zusammen: Breite 6, Gewinn 190, ein rotes und ein Winterprodukt",
        "Zweites rotes Produkt nötig: 8 (1 m, Gewinn 90) ist besser als 6 (2 m, Gewinn 80). Zwischenstand Breite 7, Gewinn 280",
        "In die restlichen 3 m passt Produkt 2 (3 m, Gewinn 100), 6 (2 m, Gewinn 80) oder 1 (2 m, Gewinn 70)",
        R`Produkt 2 bringt am meisten: Breite $10\le10$, Gewinn $280+100=380$`,
        R`Probe: rot sind 3 und 8 ($2\ge2$), Winteranteil $1/4=25\,\%$ reicht genau`,
      ],
    },
  },
  {
    fach: QM, titel: "Übungsblatt 01", nr: 2, wenn: "Predictive Analytics: Die Simulation prognostiziert",
    felder: { antwort: "Prescriptive Analytics (offizielle Lösung): Die Simulation dient dazu, eine Entscheidung zu treffen, hier die Investition bzw. die Flottenpolitik. Eine Simulation, die nur etwas vorhersagt, wäre Predictive." },
  },
  {
    fach: QM, titel: "Übungsblatt 01", nr: 8, wenn: "Predictive Analytics (What-if-Simulation)",
    felder: { antwort: "Predictive und Prescriptive Analytics (offizielle Lösung): Die Ausbreitung wird vorhergesagt (predictive), und der Vergleich der Hygienemaßnahmen hilft bei der Entscheidung, welche man ergreift (prescriptive)." },
  },
  {
    fach: QM, titel: "Übungsblatt 01", nr: 23, wenn: R`b) Umformung $\frac12\cdot I`,
    felder: {
      frage: R`Welche der folgenden Umformungen sind EZUs (elementare Zeilenumformungen)? Sofern es sich um eine EZU handelt, wurde sie wie angegeben ausgeführt. Bewerten Sie: unzulässige EZU, Rechenfehler oder korrekt, und begründen Sie. Ausgangsmatrix $\begin{pmatrix}1&2&0\\2&1&1\\3&4&1\end{pmatrix}$. b) Umformung $\frac{1}{II}\cdot I-2\cdot III$ (Ergebnis ersetzt Zeile I), Ergebnis $\begin{pmatrix}-\frac{11}{2}&-6&-2\\2&1&1\\3&4&1\end{pmatrix}$.`,
      antwort: R`Keine EZU: Hier wird durch die Zeile II geteilt. Erlaubt ist nur, eine Zeile mit einer Zahl $\neq0$ zu multiplizieren.`,
      optionen: [
        { text: "Unzulässige EZU", richtig: true, erklaerung: R`Richtig: Durch eine Zeile teilen ($\frac{1}{II}$) ist keine erlaubte Umformung.` },
        { text: "Rechenfehler", richtig: false, erklaerung: "Falsch: Schon die Umformung selbst ist nicht erlaubt, auf das Ergebnis kommt es nicht an." },
        { text: "Korrekt", richtig: false, erklaerung: "Falsch: Eine Division durch eine Zeile gibt es bei EZUs nicht." },
      ],
    },
  },
  {
    fach: QM, titel: "Übungsblatt 01", nr: 26, wenn: R`e) Umformung $I+4\cdot II$ (Ergebnis ersetzt Zeile II)`,
    felder: {
      frage: R`Welche der folgenden Umformungen sind EZUs (elementare Zeilenumformungen)? Sofern es sich um eine EZU handelt, wurde sie wie angegeben ausgeführt. Bewerten Sie: unzulässige EZU, falsch ausgeführt oder korrekt, und begründen Sie. Ausgangsmatrix $\begin{pmatrix}1&2&0\\2&1&1\\3&4&1\end{pmatrix}$. e) Umformung $I+4\cdot II$ (steht neben Zeile I, soll also Zeile I ersetzen), Ergebnis $\begin{pmatrix}1&2&0\\9&6&4\\3&4&1\end{pmatrix}$.`,
      antwort: R`EZU, aber falsch ausgeführt: Gerechnet ist richtig, $(1+8,\,2+4,\,0+4)=(9,6,4)$, das Ergebnis steht aber in Zeile II statt in Zeile I. Richtig wäre $\begin{pmatrix}9&6&4\\2&1&1\\3&4&1\end{pmatrix}$.`,
      optionen: [
        { text: "Unzulässige EZU", richtig: false, erklaerung: "Falsch: Das Vielfache einer anderen Zeile zu addieren ist erlaubt." },
        { text: "Falsch ausgeführt", richtig: true, erklaerung: "Richtig: Es wurde die falsche Zeile geändert (II statt I)." },
        { text: "Korrekt", richtig: false, erklaerung: "Falsch: Die Zahlen stimmen, stehen aber in der falschen Zeile." },
      ],
    },
  },
  {
    fach: QM, titel: "Übungsblatt 02", nr: 2, wenn: R`Gleiche Determinante haben beide genau`,
    felder: {
      tipp: R`Erst $\det B$ und $B^2$, dann $C$. Danach $A$ und $C$ Eintrag für Eintrag vergleichen: Nur der Eintrag links oben hängt von $a$ ab.`,
      antwort: R`$C=\begin{pmatrix}16&24\\12&16\end{pmatrix}$. Vergleich Eintrag für Eintrag: $4<24$, $9<12$ und $11<16$ gelten immer, es kommt nur auf $4+4a$ und $16$ an. Für $a<3$ gilt $A<C$, für $a=3$ gilt $A\le C$, für $a>3$ gibt es keine Relation.`,
      schritte: [
        R`$\det B=9-8=1$.`,
        R`$B^2=\begin{pmatrix}17&24\\12&17\end{pmatrix}$, also $C=B^2-E=\begin{pmatrix}16&24\\12&16\end{pmatrix}$.`,
        R`Einträge ohne $a$: $4<24$, $9<12$, $11<16$.`,
        R`Eintrag links oben: $4+4a<16\iff a<3$, gleich bei $a=3$, größer bei $a>3$.`,
        R`Also: $a<3$: $A<C$. $a=3$: $A\le C$. $a>3$: ein Eintrag ist größer, die anderen sind kleiner, also keine Relation.`,
      ],
    },
  },
  {
    fach: QM, titel: "Übungsblatt 04", nr: 2, wenn: "Das ist ein Standardmaximierungsproblem (Maximierung",
    felder: {
      antwort: R`Umgeformt: $\max z'=x_1+5x_2+2x_3$ mit $x_1\le 5$; $-2x_1-3x_2+x_3\le 1$; $3x_1+4x_2+x_3\le 2$; $-3x_2-2x_3\le -2$; $x\ge 0$. Das ist kein Standardmaximierungsproblem, denn die letzte rechte Seite ist negativ ($-2<0$). Der Simplex kann so nicht im Ursprung starten.`,
      schritte: [
        R`Zielfunktion: $\min z=-\max(-z)$, also $\max z'=x_1+5x_2+2x_3$.`,
        R`$-x_1\ge -5$ mit $-1$ multiplizieren: $x_1\le 5$.`,
        R`$2x_1+3x_2-x_3\ge -1$: $-2x_1-3x_2+x_3\le 1$.`,
        R`$3x_1+4x_2+x_3\le 2$ bleibt.`,
        R`$3x_2+2x_3\ge 2$: $-3x_2-2x_3\le -2$.`,
        R`Prüfen: Maximierung, nur $\le$, $x\ge0$ stimmt, aber eine rechte Seite ist negativ. Also kein Standardmaximierungsproblem.`,
      ],
    },
  },
  {
    fach: QM, titel: "Altklausur 2022 (2)", nr: 10, wenn: "(mindestens) zwei Variablen darstellen lassen; eine davon",
    felder: {
      antwort: R`Offizielle Lösung: Richtig. Bei einer freien Variablen gibt es unendlich viele Lösungen, die sich durch (mindestens) zwei Variablen darstellen lassen, jede davon kann die freie sein. (Streng genommen gibt es Ausnahmen, z. B. $x_1=3$ mit $x_2$ beliebig: Dort kann nur $x_2$ frei sein. In der Klausur zählt „Richtig“.)`,
    },
  },
];

const FACH_TEXTE: FachText[] = [
  // Ohne b ≥ 0 ist es kein Standardmaximierungsproblem (Übungsblatt 04, Woche 4)
  { fach: QM, alt: R`\ \text{ u.d.N. }\ Ax\le b,\ x\ge0;\qquad`, neu: R`\ \text{ u.d.N. }\ Ax\le b,\ x\ge0\ (b\ge0);\qquad` },
  {
    fach: QM,
    alt: "Nach der Umformung kann $b$ negativ sein, dann ist es keine Standardform mit zulässigem Ursprung.",
    neu: "Ist nach der Umformung eine rechte Seite negativ, ist es **kein** Standardmaximierungsproblem (der Ursprung ist dann nicht zulässig).",
  },
  { fach: QM, alt: R`u.d.N. $Ax\le b,\ x\ge0$.`, neu: R`u.d.N. $Ax\le b,\ x\ge0$ mit $b\ge0$ (sonst **kein** Standardmax).` },
  {
    fach: ANA,
    alt: R`(oder $\sqrt{xy}$) unter Budgetrestriktion: Beide Güter erhalten das halbe Budget.`,
    neu: R`unter Budgetrestriktion: Beide Güter erhalten das halbe Budget. Bei $\sqrt{xy}$ sind $x^*$ und $y^*$ gleich, aber $\lambda^*=\frac{1}{2\sqrt{p_xp_y}}$.`,
  },
];

const TITEL: Titel[] = [
  { fach: ANA, titel: "Altklausur 2026", wenn: "(Version A)", neuerTitel: "Altklausur 2026 (Version A)" },
  { fach: ANA, titel: "Altklausur 2026", wenn: "(Version B)", neuerTitel: "Altklausur 2026 (Version B)" },
];

export const ANZAHL_KORREKTUREN = TEXTE.length + FRAGEN.length + FACH_TEXTE.length + TITEL.length;

const enthaelt = (wert: unknown, text: string): boolean =>
  typeof wert === "string" ? wert.includes(text) : Array.isArray(wert) ? wert.some((x) => enthaelt(x, text)) : !!wert && typeof wert === "object" ? Object.values(wert).some((x) => enthaelt(x, text)) : false;

function ersetzen<T>(wert: T, alt: string, neu: string): T {
  if (typeof wert === "string") return wert.split(alt).join(neu) as T;
  if (Array.isArray(wert)) return wert.map((x) => ersetzen(x, alt, neu)) as T;
  if (wert && typeof wert === "object") return Object.fromEntries(Object.entries(wert).map(([k, x]) => [k, ersetzen(x, alt, neu)])) as T;
  return wert;
}

/** Wendet alle passenden Korrekturen auf ein Thema an. null = nichts zu ändern. */
export function korrigiere(t: KorrekturThema): (Omit<KorrekturThema, "kurs"> & { anzahl: number }) | null {
  const passt = (k: Ort) => k.fach.test(t.kurs) && k.titel === t.titel;
  let { titel, zusammenfassung } = t;
  let { aufgaben, karten } = t;
  let katalog = t.katalog ?? [];
  let anzahl = 0;
  for (const k of FRAGEN) {
    if (!passt(k) || !enthaelt(katalog[k.nr], k.wenn)) continue;
    katalog = katalog.map((f, i) => (i === k.nr ? { ...f, ...k.felder } : f));
    anzahl++;
  }
  for (const k of TEXTE) {
    if (!passt(k)) continue;
    const ziel = k.nr === undefined ? katalog : katalog[k.nr];
    if (!enthaelt(k.nr === undefined ? [ziel, zusammenfassung, aufgaben, karten] : ziel, k.alt)) continue;
    if (k.nr === undefined) {
      zusammenfassung = ersetzen(zusammenfassung, k.alt, k.neu);
      aufgaben = ersetzen(aufgaben, k.alt, k.neu);
      karten = ersetzen(karten, k.alt, k.neu);
    }
    katalog = katalog.map((f, i) => (k.nr === undefined || k.nr === i ? ersetzen(f, k.alt, k.neu) : f));
    anzahl++;
  }
  for (const k of TITEL) {
    if (!passt(k) || !enthaelt(katalog, k.wenn)) continue;
    titel = k.neuerTitel;
    anzahl++;
  }
  return anzahl ? { titel, zusammenfassung, katalog: t.katalog && katalog, aufgaben, karten, anzahl } : null;
}

/** Wendet die Korrekturen auf Formelsammlung oder Spickzettel eines Fachs an. null = nichts zu ändern. */
export function korrigiereFach<T>(kurs: string, inhalt: T): { inhalt: T; anzahl: number } | null {
  let anzahl = 0;
  for (const k of FACH_TEXTE) {
    if (!k.fach.test(kurs) || !enthaelt(inhalt, k.alt)) continue;
    inhalt = ersetzen(inhalt, k.alt, k.neu);
    anzahl++;
  }
  return anzahl ? { inhalt, anzahl } : null;
}

/** für den Test: alle neuen Texte */
export const KORREKTUR_TEXTE = [...TEXTE.map((k) => k.neu), ...FACH_TEXTE.map((k) => k.neu).filter((x) => x.includes("$")), ...FRAGEN.map((k) => k.felder)];
export const KORREKTUR_FRAGEN = FRAGEN;
