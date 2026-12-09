// Fünf feste Probeklausuren Analysis im Format der echten Klausur (12 Altklausuren HWS 2020 bis 2025):
// 25 Multiple-Choice-Aufgaben, je 4 Antworten, genau eine richtig, 90 Minuten.
// Selbst geschrieben nach den Themen der Altklausuren. Jede Rechnung ist mit sympy nachgerechnet (scripts/ana-probeklausuren).
import type { ProbeAufgabe, ProbeKlausurFest } from "./gvwlProbeklausuren.ts";
import { ANA1 } from "./ana/klausur1.ts";
import { ANA2 } from "./ana/klausur2.ts";
import { ANA3 } from "./ana/klausur3.ts";
import { ANA4 } from "./ana/klausur4.ts";
import { ANA5 } from "./ana/klausur5.ts";

/** Thema, Frage, richtige Antwort, drei falsche Antworten, Erklärung */
export type AnaRoh = [t: string, f: string, richtig: string, falsch: string[], e: string];

/** Antworten in fester, aber gemischter Reihenfolge (immer gleich, damit alle dieselbe Klausur sehen) */
function bauen([t, f, richtig, falsch, e]: AnaRoh, seed: number): ProbeAufgabe {
  const alle = [richtig, ...falsch];
  let s = seed;
  for (let i = alle.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const j = Math.floor((s / 2147483648) * (i + 1));
    [alle[i], alle[j]] = [alle[j], alle[i]];
  }
  return { t, f, o: alle, r: alle.indexOf(richtig), e };
}

export const ANA_PROBEKLAUSUREN: ProbeKlausurFest[] = [ANA1, ANA2, ANA3, ANA4, ANA5].map((roh, i) => ({
  nr: i + 1,
  titel: `Probeklausur ${i + 1}`,
  aufgaben: roh.map((x, j) => bauen(x as AnaRoh, (i + 1) * 6151 + j * 92821 + 29)),
}));
