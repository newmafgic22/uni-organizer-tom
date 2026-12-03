// Prüfungs-Simulation: Umfang wie die echte Klausur, Punkte und Note.
import { noteFuer } from "./noten.ts";

export type SimBewertung = "richtig" | "teilweise" | "falsch";

/** Wie viele Fragen in die Simulation kommen (angelehnt an die echte Klausur, siehe Steckbrief) */
export function simUmfang(fach: string, minuten: number): number {
  if (/volkswirtschaft/i.test(fach)) return 30; // 30 Teilaufgaben in 120 min
  if (/analysis/i.test(fach)) return 25; // 25 MC in 90 min
  if (/quantitative/i.test(fach)) return 20; // 45 Punkte in 45 min
  if (/bildungspsychologie/i.test(fach)) return 40;
  if (/wirtschaftsp/i.test(fach)) return 15; // offene Fragen mit Punkten
  return Math.max(10, Math.min(40, Math.round(minuten / 3)));
}

/** Punkte einer Frage: MC 1 Punkt, offene Fragen je nach Anforderungsbereich 1–3 */
export const maxPunkte = (k: { optionen?: unknown[]; afb?: number }) => (k.optionen?.length ? 1 : Math.min(3, Math.max(1, k.afb ?? 1)));

export const punkteFuer = (b: SimBewertung | undefined, max: number) => (b === "richtig" ? max : b === "teilweise" ? max / 2 : 0);

/** MC automatisch: alles richtig angekreuzt → richtig, genau ein Fehler (bei ≥ 4 Optionen) → teilweise. Nichts angekreuzt → falsch.
 *  Bei „genau eine richtig“ (VWL) gibt es kein teilweise. */
export function mcBewertung(optionen: { richtig: boolean }[], gewaehlt: number[]): SimBewertung {
  if (!gewaehlt.length) return "falsch";
  const fehler = optionen.reduce((a, o, i) => a + (o.richtig !== gewaehlt.includes(i) ? 1 : 0), 0);
  if (!fehler) return "richtig";
  const eineRichtig = optionen.filter((o) => o.richtig).length === 1;
  return fehler === 1 && !eineRichtig && optionen.length >= 4 ? "teilweise" : "falsch";
}

export function simErgebnis(details: { b?: SimBewertung; max: number }[], bestehen = 50) {
  const gesamt = details.reduce((a, d) => a + d.max, 0);
  const punkte = details.reduce((a, d) => a + punkteFuer(d.b, d.max), 0);
  const prozent = gesamt ? (punkte / gesamt) * 100 : 0;
  return { gesamt, punkte, prozent, note: noteFuer(prozent, bestehen) };
}

/** XP für eine Simulation: 30 fürs Durchziehen, +1 je Prozentpunkt über 50, +20 fürs Bestehen */
export function simXp(prozent: number) {
  return 30 + Math.max(0, Math.round(prozent - 50)) + (prozent >= 50 ? 20 : 0);
}
