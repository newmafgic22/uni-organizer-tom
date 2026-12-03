// Notenskala für Notenrechner und Prüfungs-Simulation.
// Übliche lineare Skala an der Uni Mannheim (wenn der Lehrstuhl nichts anderes sagt): ab 50 % bestanden (4,0),
// danach alle 5 % eine Notenstufe besser, ab 95 % eine 1,0. Echte Klausuren können anders gestuft sein (Schätzung).

export const NOTEN = [1.0, 1.3, 1.7, 2.0, 2.3, 2.7, 3.0, 3.3, 3.7, 4.0] as const;

/** Prozent, ab dem eine Note erreicht ist (bestehen = Prozent für 4,0) */
export function abProzent(note: number, bestehen = 50): number {
  const i = NOTEN.findIndex((n) => Math.abs(n - note) < 0.01);
  if (i < 0) return note >= 5 ? 0 : 100;
  const schritt = (100 - bestehen) / NOTEN.length; // 10 Stufen zwischen Bestehensgrenze und 100 %
  return Math.round((bestehen + (NOTEN.length - 1 - i) * schritt) * 10) / 10;
}

/** Note zu einem Prozentwert */
export function noteFuer(prozent: number, bestehen = 50): number {
  for (const n of NOTEN) if (prozent >= abProzent(n, bestehen) - 1e-9) return n;
  return 5.0;
}

export const noteText = (n: number) => n.toFixed(1).replace(".", ",");

/** Wie viele Klausurpunkte brauche ich für Note X (mit Bonuspunkten, die auf die Klausur kommen)? */
export function brauchePunkte(p: { note: number; max: number; bonus?: number; bestehen?: number }): number {
  const ziel = (abProzent(p.note, p.bestehen ?? 50) / 100) * p.max;
  // auf halbe Punkte aufrunden
  return Math.max(0, Math.ceil((ziel - (p.bonus ?? 0)) * 2 - 1e-9) / 2);
}

/** Note aus Klausurpunkten plus Bonus (Bonus kann nicht über das Maximum heben) */
export function noteAusPunkten(p: { punkte: number; max: number; bonus?: number; bestehen?: number }): number {
  const gesamt = Math.min(p.max, p.punkte + (p.bonus ?? 0));
  return noteFuer((gesamt / p.max) * 100, p.bestehen ?? 50);
}

export const notenFarbe = (n: number) =>
  n <= 1.7 ? "text-emerald-600 dark:text-emerald-400" : n <= 2.7 ? "text-lime-600 dark:text-lime-400" : n <= 4 ? "text-amber-600 dark:text-amber-400" : "text-red-600 dark:text-red-400";
