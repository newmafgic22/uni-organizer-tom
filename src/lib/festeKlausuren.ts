// Feste Probeklausuren im Format der echten Klausur (GVWL zehn, die anderen Fächer je fünf).
// Probeklausur (/lernen/probeklausur) und Prüfungs-Simulation (/lernen/simulation) nutzen dieselben Klausuren.
// Neue Probeklausuren schreiben: vorher lernlauf/kalibrierung.md lesen (Erfahrungen aus echten Klausuren, fachübergreifende Meta-Regeln).
import { GVWL_BESTEHEN, GVWL_MINUTEN, GVWL_PROBEKLAUSUREN, type ProbeKlausurFest } from "./gvwlProbeklausuren.ts";
import { BP_PROBEKLAUSUREN } from "./bpProbeklausuren.ts";
import { COTUTOR_KLAUSUREN } from "./bp/cotutorKlausuren.ts";
import { ANA_PROBEKLAUSUREN } from "./anaProbeklausuren.ts";
import { ANA_KLAUSUR_2026_FEST } from "./ana/klausur2026.ts";
import { QM_PROBEKLAUSUREN } from "./qmProbeklausuren.ts";
import { GVWL_KLAUSUR_2026_FEST } from "./gvwlKlausur2026.ts";
import { WIP_PROBEKLAUSUREN } from "./wipProbeklausuren.ts";

export type FestesFach = {
  /** Kürzel für gemeinsame Runden: Karten werden als "<kuerzel>:<nr>" gespeichert */
  kuerzel: "gvwl" | "bp" | "ana" | "qm" | "wip";
  /** erkennt den Kurs am Namen */
  passt: RegExp;
  minuten: number;
  bestehen: number;
  klausuren: ProbeKlausurFest[];
  /** ein Satz zum Aufbau, steht über der Probeklausur */
  format: string;
  /**
   * Die festen Klausuren kommen zur zufälligen Probeklausur/Simulation dazu, statt sie zu ersetzen
   * (z. B. WiPäd: nur eine kurze Übungsklausur, die echte Klausur ist länger). Ohne Nummer bleibt es bei der zufälligen.
   */
  zusaetzlich?: true;
};

const FAECHER: FestesFach[] = [
  {
    kuerzel: "gvwl",
    passt: /volkswirtschaft/i,
    minuten: GVWL_MINUTEN,
    bestehen: GVWL_BESTEHEN,
    // Nr. 11 ist die echte Klausur vom 12.12.2026 (zum Nachüben, zählt wie normale Fragen)
    klausuren: [...GVWL_PROBEKLAUSUREN, GVWL_KLAUSUR_2026_FEST],
    format:
      "30 Aufgaben, zuerst 15 Mikro, dann 15 Makro, je 11 Multiple Choice (genau eine Antwort richtig) und 4 Rechenaufgaben, bei denen nur das Ergebnis ins Lösungsfeld kommt. Jede Aufgabe 1 Punkt",
  },
  {
    kuerzel: "bp",
    passt: /bildungspsychologie/i,
    minuten: 90,
    bestehen: 50,
    // Nr. 6–10 bestehen nur aus Fragen des CoTutors (digitaler Tutor des Lehrstuhls, zählt wie Altklausuren)
    klausuren: [...BP_PROBEKLAUSUREN, ...COTUTOR_KLAUSUREN],
    format:
      "30 Fragen, nach Themen sortiert. Jede Frage hat 5 Antworten, und es steht dabei, wie viele davon richtig sind. Jedes richtige Kreuz zählt 1 Punkt. Wer mehr ankreuzt, als richtig sind, bekommt für die Frage 0 Punkte. Minuspunkte gibt es nicht. Die CoTutor-Klausuren (6 bis 10) bestehen nur aus Fragen des CoTutors, dort haben manche Fragen weniger als 5 Antworten",
  },
  {
    kuerzel: "ana",
    passt: /analysis/i,
    minuten: 90,
    bestehen: 52, // sicher bestanden ab 13 von 25 Punkten (Deckblatt der echten Klausur)
    // Nr. 6 ist die echte Klausur vom 17.12.2026 (zum Nachüben, zählt wie normale Fragen)
    klausuren: [...ANA_PROBEKLAUSUREN, ANA_KLAUSUR_2026_FEST].sort((a, b) => a.nr - b.nr),
    format: "25 Multiple-Choice-Aufgaben quer durch alle Themen, je 4 Antworten, genau eine ist richtig. Jede Aufgabe 1 Punkt, sicher bestanden ab 13 Punkten",
  },
  {
    kuerzel: "qm",
    passt: /quantitative/i,
    minuten: 45,
    bestehen: 50,
    klausuren: QM_PROBEKLAUSUREN,
    format:
      "5 Aufgaben mit je 9 Punkten (Matrixrechnung, Lineare Algebra, Optimierung grafisch, Simplex, Anwendung), zusammen 45 Punkte. Ohne Taschenrechner, mit Stift und Papier rechnen. Meist trägst du nur das Ergebnis ein oder wählst eine Antwort. Zeichnung und Modell bewertest du selbst mit der Musterlösung",
  },
  {
    kuerzel: "wip",
    passt: /wirtschaftsp(ä|ae)dagogik/i,
    minuten: 30,
    // bestanden ab 20 von 30 Punkten
    bestehen: 66,
    klausuren: WIP_PROBEKLAUSUREN,
    format:
      "echte Übungsklausur HWS 2026 aus der Übung: 7 Aufgaben, 30 Punkte in 30 Minuten, keine Hilfsmittel, bestanden ab 20 Punkten. Überwiegend offene Fragen (in ganzen Sätzen antworten, selbst nach Musterlösung bewerten), dazu Richtig/Falsch und Zuordnungen",
    zusaetzlich: true,
  },
];

/** Hat dieses Fach feste Probeklausuren? (Kursname, z. B. "Grundlagen der Volkswirtschaftslehre [V] (HWS 2026)") */
export const festesFach = (kursName: string | null | undefined) => FAECHER.find((f) => f.passt.test(kursName ?? ""));

export const festeKlausur = (fach: FestesFach, nr: number) => fach.klausuren.find((k) => k.nr === nr) ?? fach.klausuren[0];

/** Themen-Kennung einer festen Klausur in Simulationen und gemeinsamen Runden: "gvwl:3", "bp:1" */
export const FEST_THEMA = /^(gvwl|bp|ana|qm|wip):(\d+)$/;

/** Aufgaben einer festen Klausur als Karten (für Probeklausur und Prüfungs-Simulation) */
export function festeKarten(fach: FestesFach, nr: number, kursId: string) {
  return festeKlausur(fach, nr).aufgaben.map((a, i) => {
    // festKlausur: Antworten zählen wie normale Fragen (Tagesziel, Glücksrad, XP …), gespeichert als "probe:<kuerzel>:<nr>:<aufgabe>"
    const basis = { frage: a.f, antwort: a.e, afb: 0, thema: a.t, quelle: `Aufgabe ${i + 1}`, kursId, nr: i, festKlausur: `${fach.kuerzel}:${nr}` };
    if (a.o && Array.isArray(a.r)) {
      // Kreuz-Aufgabe: Zahl der richtigen Antworten ist bekannt, jedes richtige Kreuz 1 Punkt
      const r = a.r;
      return { ...basis, optionen: a.o.map((text, j) => ({ text, richtig: r.includes(j) })), kreuze: true, punkte: r.length };
    }
    if (a.o) return { ...basis, optionen: a.o.map((text, j) => ({ text, richtig: j === a.r })), einzeln: true, punkte: a.p };
    if (a.z !== undefined) return { ...basis, zahl: { wert: a.z, toleranz: a.tol }, punkte: a.p };
    return { ...basis, punkte: a.p };
  });
}

/** Feste Klausur zu einer Themen-Kennung ("gvwl:3") für Verlauf und Einzelansicht */
export function festNachThema(t: string) {
  const m = String(t).match(FEST_THEMA);
  if (!m) return null;
  const fach = FAECHER.find((f) => f.kuerzel === m[1]);
  if (!fach) return null;
  const klausur = fach.klausuren.find((k) => k.nr === Number(m[2]));
  return klausur ? { fach, klausur } : null;
}
