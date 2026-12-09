// Fünf feste Probeklausuren Bildungspsychologie im Format der echten Klausur (Folien der letzten Vorlesung):
// Fragen nach Themen sortiert, je 5 Antworten, bei jeder Frage steht die Zahl der richtigen Antworten (= Punkte).
// Mehr Kreuze als richtige Antworten = 0 Punkte für die Frage, keine Minuspunkte.
// Selbst geschrieben nach den Zusammenfassungen aller Vorlesungen (inkl. selbstreguliertes Lernen und Statistik).
// Die Zahl der Fragen (30) ist eine Annahme, sie ist in den Folien nicht genannt.
import type { ProbeAufgabe, ProbeKlausurFest } from "./gvwlProbeklausuren.ts";
import { BP1 } from "./bp/klausur1.ts";
import { BP2 } from "./bp/klausur2.ts";
import { BP3 } from "./bp/klausur3.ts";
import { BP4 } from "./bp/klausur4.ts";
import { BP5 } from "./bp/klausur5.ts";

/** Thema, Frage, richtige Antworten, falsche Antworten, Erklärung */
export type BpRoh = [t: string, f: string, richtig: string[], falsch: string[], e: string];

/** Antworten in fester, aber gemischter Reihenfolge (immer gleich, damit alle dieselbe Klausur sehen) */
function bauen([t, f, richtig, falsch, e]: BpRoh, seed: number): ProbeAufgabe {
  const alle = [...richtig.map((text) => ({ text, r: true })), ...falsch.map((text) => ({ text, r: false }))];
  let s = seed;
  for (let i = alle.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const j = Math.floor((s / 2147483648) * (i + 1));
    [alle[i], alle[j]] = [alle[j], alle[i]];
  }
  return { t, f, o: alle.map((x) => x.text), r: alle.flatMap((x, i) => (x.r ? [i] : [])), e };
}

export const BP_PROBEKLAUSUREN: ProbeKlausurFest[] = [BP1, BP2, BP3, BP4, BP5].map((roh, i) => ({
  nr: i + 1,
  titel: `Probeklausur ${i + 1}`,
  aufgaben: roh.map((x, j) => bauen(x, (i + 1) * 7919 + j * 104729 + 17)),
}));
