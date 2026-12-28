// Kurs-Steckbrief: belegte Fakten pro Fach (ECTS, Klausur, Prüfer, Hilfsmittel …).
// Nur Fakten mit Quelle eintragen. Was nicht belegt ist, bleibt weg bzw. steht als "unbekannt" da.
// Quellen (Stand 01.12.2026):
//  MK  = Modulkatalog B.Sc. Wirtschaftspädagogik (bwl.uni-mannheim.de/modulkatalog-bachelor-wirtschaftspaedagogik)
//  PO  = Prüfungsordnung B.Sc. WiPäd 2023 (PO_82_181_H_2023, Lesefassung Stand 13.10.2025)
//  sonst: ILIAS-Folien/README des Kurses (Dateiname in quelle)

export type Fakt = { label: string; wert: string; quelle?: string };

export type Steckbrief = {
  /** Modulkürzel laut Modulkatalog */
  code?: string;
  modul: string;
  ects: number;
  /** Gesamtarbeitsaufwand in Stunden (MK) */
  aufwandStd: number;
  /** Semesterwochenstunden Präsenz, z. B. "Vorlesung 2 SWS · Übung 1 SWS" (MK) */
  sws: string;
  pruefer: string;
  /** Prüfungsform und -dauer laut Modulkatalog */
  klausurMinuten: number;
  /** Punktzahl kurz, nur wenn belegt (für die Übersicht) */
  punkte?: string;
  /** weitere belegte Fakten zur Klausur */
  klausur: Fakt[];
  /** Fakten zur Veranstaltung (Vorlesungen, Dozenten …) */
  kurs: Fakt[];
  /** Wort/Muster, an dem die Portal2-Prüfung erkannt wird */
  portal2: RegExp;
};

const MK = "Modulkatalog";

/** Schlüssel = Anzeigename des Fachs (anzeigeName), klein geschrieben, Teilstring reicht. */
const STECKBRIEFE: { passt: RegExp; s: Steckbrief }[] = [
  {
    passt: /volkswirtschaft/i,
    s: {
      code: "ECO 301",
      modul: "Grundlagen der Volkswirtschaftslehre",
      ects: 8,
      aufwandStd: 240,
      sws: "Vorlesung 4 SWS · Übung 2 SWS",
      pruefer: "Prof. Dr. Carsten Trenkler",
      klausurMinuten: 120,
      punkte: "30 Punkte (Altklausur 2024)",
      portal2: /Volkswirtschaftslehre/i,
      klausur: [
        { label: "Aufbau", wert: "30 Teilaufgaben: je 15 Mikro und Makro, davon jeweils 11 Multiple Choice (4 Antworten, genau eine richtig) und 4 Rechenaufgaben mit Zahl ins Lösungsfeld, ohne Rechenweg", quelle: "GVWL Vorlesung 01" },
        { label: "Punkte", wert: "maximal 30 Punkte (Altklausur 2024)", quelle: "Klausur GVWL 2024 Musterlösung" },
        { label: "Bestehen", wert: "sicher bestanden ab 50 % der Punkte (Altklausur 2024)", quelle: "Klausur GVWL 2024 Musterlösung" },
        { label: "Format", wert: "Papier-Klausur in Präsenz, Lösungen in einen Lösungsbogen übertragen (2024 und 2025 war sie noch am Laptop)", quelle: "GVWL Vorlesung 01" },
        { label: "Hilfsmittel", wert: "Schreibmittel und ein nicht-programmierbarer Taschenrechner (Stand Altklausur 2024, für 2026 nicht extra bestätigt)", quelle: "Klausur GVWL 2024 Musterlösung" },
        { label: "Klausurrelevant", wert: "Vorlesung und Übungen. Das Lehrbuch (Mankiw/Taylor) weicht teils ab", quelle: "GVWL Vorlesung 01" },
        { label: "Nicht klausurrelevant", wert: "Kapitel 36 (Phillips-Kurve) ab Folie 23: disinflatorische Geldpolitik mit adaptiven und rationalen Erwartungen, Kosten der Disinflation. Relevant sind nur die Folien 1–22", quelle: "Vorlesung am 11.12.2026 (nur bis Folie 22 gekommen)" },
      ],
      kurs: [
        { label: "Vorlesungen", wert: "11 Mikro-Vorlesungen (Dr. Alexander Donges) und 11 Makro-Kapitel plus Einführung (Steffen Habermalz, PhD)", quelle: "ILIAS-Ordner Vorlesungsfolien" },
        { label: "Altklausuren", wert: "gleiches Format wie die Herbst-Klausuren 2014 bis 2025", quelle: "GVWL Vorlesung 01" },
      ],
    },
  },
  {
    passt: /bildungspsychologie/i,
    s: {
      modul: "Einführung in die Bildungspsychologie",
      ects: 5,
      aufwandStd: 150,
      sws: "Vorlesung 2 SWS",
      pruefer: "Prof. Dr. Stefan Münzer",
      klausurMinuten: 90,
      portal2: /Bildungspsychologie/i,
      klausur: [
        { label: "Aufbau", wert: "Multiple Choice in Präsenz, Fragen zu allen Themen, Verständnis mit Argumenten statt Auswendiglernen", quelle: "Folien 01 Einführung" },
        { label: "Fragen", wert: "nach Themen sortiert (auch selbstreguliertes Lernen und Statistik), je 5 Antworten A–E. Bei jeder Frage steht, wie viele Antworten richtig sind", quelle: "Folien 13 Schulsystem" },
        { label: "Wertung", wert: "1 Punkt je richtigem Kreuz, keine Minuspunkte. Mehr Kreuze als richtige Antworten = 0 Punkte für die Frage", quelle: "Folien 13 Schulsystem" },
        { label: "Bestehen", wert: "mindestens die Hälfte der möglichen Punkte", quelle: "README zur Vorlesung" },
        { label: "Punkte", wert: "Gesamtzahl unbekannt, pro Frage so viele Punkte wie richtige Antworten", quelle: "Folien 13 Schulsystem" },
        { label: "Erfahrung", wert: "Durchfallen ist laut Lehrstuhl selten, sehr gute Noten aber auch nicht häufig", quelle: "README zur Vorlesung" },
        { label: "Zweittermin", wert: "kurz vor Beginn der Vorlesungszeit im Frühjahr 2027", quelle: "README zur Vorlesung" },
        { label: "Für WiPäd", wert: "benotet, Anmeldung für 1. oder 2. Termin möglich", quelle: "Folien 01 Einführung" },
      ],
      kurs: [
        { label: "Vorlesungen", wert: "14 Termine (Do 12:00–13:30, SO 108), nicht aufgezeichnet", quelle: "README zur Vorlesung" },
        { label: "Lernsystem", wert: "CoTutor. Gute Nutzung sagt laut Lehrstuhl gute Klausurergebnisse voraus", quelle: "README zur Vorlesung" },
        { label: "Versuchspersonenstunden", wert: "10 VPN-Stunden innerhalb der ersten 5 Semester (nur Studien der Lehrstühle Bildungspsychologie und Pädagogische Psychologie)", quelle: "Folien 01 Einführung" },
      ],
    },
  },
  {
    passt: /analysis/i,
    s: {
      code: "CC 301",
      modul: "Analysis",
      ects: 5,
      aufwandStd: 150,
      sws: "Vorlesung 2 SWS · Übung 2 SWS",
      pruefer: "Steffen Habermalz, PhD",
      klausurMinuten: 90,
      punkte: "25 Punkte",
      portal2: /^Analysis/i,
      klausur: [
        { label: "Aufbau", wert: "25 Multiple-Choice-Fragen, Präsenzklausur", quelle: "Einführung Analysis 26" },
        { label: "Punkte", wert: "25 Punkte, 1 Punkt je Aufgabe. Falsches Kreuz, kein Kreuz oder mehrere Kreuze = 0 Punkte, keine Minuspunkte", quelle: "Deckblatt Klausur 17.12.2026" },
        { label: "Bestehen", wert: "sicher bestanden ab 13 von 25 Punkten, oder wer zu den besten 60 % gehört", quelle: "Deckblatt Klausur 17.12.2026" },
        { label: "Lösungsbogen", wert: "Es zählt nur der Lösungsbogen: Kreise ganz ausmalen, kein Bleistift, kein Tipp-Ex. Spätestens 10 Minuten vor Schluss übertragen", quelle: "Deckblatt Klausur 17.12.2026" },
        { label: "Zweittermin", wert: "zwischen 06.02. und 13.02.2027, der genaue Tag steht in Portal2. An- und Ummelden geht bis 3 Tage vorher", quelle: "Prüfungstermine Uni Mannheim" },
        { label: "Hilfsmittel", wert: "Taschenrechner ohne Ableitungen, Integrale, Gleichungssysteme/Matrizen, Wertetabellen und Grenzwerte, nicht programmierbar", quelle: "TaschenrechnerAnalysis26.pdf" },
        { label: "Erlaubte Rechner", wert: "Casio FX-82MS-2, Casio FX-82MS, Sharp EL-W531XG, TI-30 eco RS, TI-30X, TI-34 MultiView, Genie 82 SC", quelle: "TaschenrechnerAnalysis26.pdf" },
        { label: "Verboten (Auswahl)", wert: "u. a. TI-30X Plus MathPrint, TI-30X Plus MultiView, TI-30X Pro MathPrint, Casio fx-82/85/87/991 DE X bzw. ClassWiz, fx-82 ES Plus, fx-350 ES Plus", quelle: "TaschenrechnerAnalysis26.pdf" },
      ],
      kurs: [
        { label: "Vorlesungen", wert: "6 Foliensätze (Lec 0 bis 5) plus Einführung, Di digital und Do in Präsenz, dazu Videos", quelle: "ILIAS-Ordner Vorlesungsfolien" },
        { label: "Buch", wert: "Sydsaeter u. a.: Mathematik für Wirtschaftswissenschaftler", quelle: "Einführung Analysis 26" },
      ],
    },
  },
  {
    passt: /quantitative/i,
    s: {
      code: "CC 303",
      modul: "Quantitative Methoden",
      ects: 3,
      aufwandStd: 90,
      sws: "Vorlesung 2 SWS · Übung 2 SWS · Tutorium 2 SWS",
      pruefer: "Prof. Dr. Cornelia Schön",
      klausurMinuten: 45,
      punkte: "45 Punkte",
      portal2: /Quantitative Methoden/i,
      klausur: [
        { label: "Punkte", wert: "45 Punkte in 45 Minuten, also etwa 1 Punkt pro Minute", quelle: "QM Orga Slides 2026" },
        { label: "Bestehen", wert: "sicher bestanden ab 22,5 Punkten (50 %), höchstens 30 % fallen durch (Altklausuren 2024)", quelle: "Deckblatt QM-Klausur 2024" },
        { label: "Hilfsmittel", wert: "Cheat Sheet: 2 Einzelseiten oder 1 Doppelseite. Kein Taschenrechner", quelle: "QM Orga Slides 2026" },
        { label: "Bonus", wert: "keine Bonuspunkte", quelle: "QM Orga Slides 2026" },
        { label: "Zweittermin", wert: "08.02.2027 (Einsicht Ersttermin 15.01.2027)", quelle: "QM Orga Slides 2026" },
      ],
      kurs: [
        { label: "Vorlesungen", wert: "6 Vorlesungen als Lernmodule (VL 1 bis 6) plus Q&A, 6 Übungsblätter", quelle: "QM Orga Slides 2026" },
        { label: "Lernmodule", wert: "bleiben bis zum Zweittermin verfügbar", quelle: "QM Orga Slides 2026" },
      ],
    },
  },
  {
    passt: /wirtschaftsp(ä|ae)dagogik/i,
    s: {
      code: "WP1",
      modul: "Grundlagen der Wirtschaftspädagogik",
      ects: 4,
      aufwandStd: 120,
      sws: "Vorlesung 2 SWS · Übung 1 SWS",
      pruefer: "Prof. Dr. Carmela Aprea, Prof. Dr. Dirk Ifenthaler, Prof. Dr. Andreas Rausch, Prof. Dr. Jürgen Seifried",
      klausurMinuten: 90,
      portal2: /Wirtschaftsp(ä|ae)dagogik/i,
      klausur: [
        { label: "Format", wert: "am eigenen Laptop (Bring Your Own Device) im Safe Exam Browser", quelle: "Portal2" },
        { label: "Aufbau", wert: "offene Fragen mit Punkten (Definieren, Nennen, Erläutern, Zuordnen und Begründen an Fällen)", quelle: "Beispielaufgabe Vorlesung 7" },
        { label: "Punkte", wert: "unbekannt für die echte Klausur. Die Übungsklausur hatte 30 Punkte in 30 Minuten" , quelle: "Probeklausur GWP HWS 2026" },
        { label: "Bestehen (Übungsklausur)", wert: "ab 20 Punkten, oder relativ: wer zu den besten 60 % gehört", quelle: "Probeklausur GWP HWS 2026" },
        { label: "Hilfsmittel", wert: "keine (laut Übungsklausur)", quelle: "Probeklausur GWP HWS 2026" },
        { label: "Klausurrelevant", wert: "Vorlesung, Übung und die Literatur, die am Ende jeder Vorlesung genannt wird", quelle: "GWP 01 Organisatorisches" },
      ],
      kurs: [
        { label: "Vorlesungen", wert: "12 Vorlesungen (letzte am 08.12.: Zusammenführung und Fragen zur Klausur), 6 Übungen", quelle: "GWP 01 Organisatorisches" },
      ],
    },
  },
  {
    passt: /finanzmathematik/i,
    s: {
      code: "CC 302",
      modul: "Grundlagen der Finanzmathematik",
      ects: 3,
      aufwandStd: 90,
      sws: "Vorlesung 2 SWS · Übung 2 SWS · Tutorium 2 SWS",
      pruefer: "Prof. Dr. Simon Rother",
      klausurMinuten: 45,
      punkte: "45 Punkte",
      portal2: /Finanzmathematik/i,
      klausur: [
        { label: "Punkte", wert: "45 Punkte in 45 Minuten", quelle: "Deckblatt Klausur" },
        { label: "Hilfsmittel", wert: "1 Blatt DIN A4 Formelsammlung (Vorder- und Rückseite) und ein Taschenrechner von der Liste", quelle: "Deckblatt Klausur" },
        { label: "Vorleistung", wert: "mindestens 3 von 5 Übungsblättern bestehen", quelle: MK },
      ],
      kurs: [{ label: "Vorlesungen", wert: "5 Teile plus Einführung und Q&A", quelle: "ILIAS-Ordner Vorlesung" }],
    },
  },
];

export function steckbriefFuer(fachName: string): Steckbrief | null {
  return STECKBRIEFE.find((x) => x.passt.test(fachName))?.s ?? null;
}

export const GESAMT_ECTS = 180;
/** Orientierungsprüfung: so viele ECTS bis Ende 3. Semester (PO § 6) */
export const ORIENTIERUNG_ECTS = 44;

/** Alle Steckbriefe (z. B. um Prüfungstiteln aus Portal2 ihre ECTS zuzuordnen) */
export const alleSteckbriefe = () => STECKBRIEFE.map((x) => x.s);

/** Regeln aus der Prüfungsordnung, gelten für alle Kurse */
export const PO_REGELN: Fakt[] = [
  { label: "Versuche", wert: "2 Versuche pro Prüfung. Danach im ganzen Studium höchstens 3-mal ein dritter Versuch (Joker)", quelle: "PO § 23" },
  { label: "Orientierungsprüfung", wert: "44 ECTS bis Ende 3. Semester (Soll: Ende 2.). Es zählen nur Prüfungen, die spätestens im 2. Versuch bestanden sind", quelle: "PO § 6" },
  { label: "Bestanden", wert: "ab Note 4,0", quelle: "PO § 22" },
  { label: "Notenverbesserung", wert: "nicht möglich: Eine bestandene Prüfung kann man nicht wiederholen", quelle: "PO § 23" },
  { label: "Nicht erschienen", wert: "Wer trotz Anmeldung fehlt, hat den Versuch nicht bestanden (Abmelden nur in der Frist im Portal)", quelle: "PO § 13, § 22" },
  { label: "Wiederholung", wert: "nach Nichtbestehen Pflichtanmeldung zum nächstmöglichen Termin", quelle: "PO § 13" },
];

export function prozentVonGesamt(ects: number) {
  return (Math.round((ects / GESAMT_ECTS) * 1000) / 10).toLocaleString("de-DE");
}
