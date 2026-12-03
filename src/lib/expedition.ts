// Team-Expedition „Winterfeldzug Mannheim“: alle sammeln zusammen Schritte (richtige Antworten), 5 Etappen mit Belohnung für alle.
// Reine Logik (getestet in tests/expedition.test.ts).

export type Etappe = { nr: number; name: string; bei: number; lohn: string; art: "muenzen" | "rahmen" | "banner"; muenzen?: number; artikel?: string };

export const EXPEDITION = {
  id: "winter-26",
  name: "Winterfeldzug Mannheim",
  start: "2026-12-03",
  ende: "2026-12-21",
  etappen: [
    { nr: 1, name: "Neckarau", bei: 200, lohn: "50 Münzen", art: "muenzen", muenzen: 50 },
    { nr: 2, name: "Hauptbahnhof", bei: 500, lohn: "100 Münzen", art: "muenzen", muenzen: 100 },
    { nr: 3, name: "Wasserturm", bei: 900, lohn: "Team-Rahmen", art: "rahmen", artikel: "rahmen-feldzug" },
    { nr: 4, name: "Planken", bei: 1400, lohn: "200 Münzen", art: "muenzen", muenzen: 200 },
    { nr: 5, name: "Schloss", bei: 2000, lohn: "Team-Banner", art: "banner", artikel: "hg-feldzug" },
  ] as Etappe[],
};

export type ExpZeile = { user_id: string; tag: string; course_id: string; richtig: number };
export type ExpFach = { id: string; name: string; fragen: number; klausur: string | null };

/**
 * Steilhang: das Fach, das an diesem Tag doppelt zählt. Es ist das bisher am wenigsten geübte Fach
 * (richtige Antworten aller vor diesem Tag, gemessen an der Zahl der Fragen), dessen Klausur noch kommt.
 * Hängt nur von den Tagen davor ab, bleibt also den ganzen Tag gleich und ändert sich nie rückwirkend.
 */
export function steilhangFach(tag: string, zeilen: ExpZeile[], faecher: ExpFach[]): string | null {
  const offen = faecher.filter((f) => f.klausur && f.klausur >= tag && f.fragen > 0);
  if (!offen.length) return null;
  const geuebt = new Map<string, number>();
  for (const z of zeilen) if (z.tag < tag) geuebt.set(z.course_id, (geuebt.get(z.course_id) ?? 0) + z.richtig);
  return [...offen].sort((a, b) => (geuebt.get(a.id) ?? 0) / a.fragen - (geuebt.get(b.id) ?? 0) / b.fragen || a.klausur!.localeCompare(b.klausur!) || a.id.localeCompare(b.id))[0].id;
}

export type ExpeditionStand = {
  schritte: number;
  ziel: number;
  /** Schritte je Person */
  proPerson: Map<string, number>;
  /** Schritte heute je Person */
  heute: Map<string, number>;
  /** Anzahl erreichter Etappen (0–5) */
  erreicht: number;
  /** Index der nächsten Etappe (= erreicht), 5 wenn am Ziel */
  bisNaechste: number;
  steilhang: string | null;
  tageRest: number;
  aktiv: boolean;
  vorbei: boolean;
};

export function expeditionStand(heute: string, personen: string[], zeilen: ExpZeile[], faecher: ExpFach[]): ExpeditionStand {
  const e = EXPEDITION;
  const proPerson = new Map(personen.map((p) => [p, 0]));
  const heuteMap = new Map(personen.map((p) => [p, 0]));
  const steil = new Map<string, string | null>();
  for (const z of zeilen) {
    if (z.tag < e.start || z.tag > e.ende || !proPerson.has(z.user_id) || z.richtig <= 0) continue;
    if (!steil.has(z.tag)) steil.set(z.tag, steilhangFach(z.tag, zeilen, faecher));
    const n = z.richtig * (steil.get(z.tag) === z.course_id ? 2 : 1);
    proPerson.set(z.user_id, proPerson.get(z.user_id)! + n);
    if (z.tag === heute) heuteMap.set(z.user_id, heuteMap.get(z.user_id)! + n);
  }
  const ziel = e.etappen[e.etappen.length - 1].bei;
  const schritte = [...proPerson.values()].reduce((s, x) => s + x, 0);
  const erreicht = e.etappen.filter((x) => schritte >= x.bei).length;
  const naechste = e.etappen[erreicht];
  return {
    schritte,
    ziel,
    proPerson,
    heute: heuteMap,
    erreicht,
    bisNaechste: naechste ? naechste.bei - schritte : 0,
    steilhang: heute >= e.start && heute <= e.ende ? steilhangFach(heute, zeilen, faecher) : null,
    tageRest: Math.max(0, Math.round((Date.parse(`${e.ende}T12:00:00Z`) - Date.parse(`${heute}T12:00:00Z`)) / 86_400_000)),
    aktiv: heute >= e.start && heute <= e.ende,
    vorbei: heute > e.ende,
  };
}

/** Position auf dem Weg (Index in der Route, mit Nachkommastellen): linear zwischen den Etappen */
export function wegPosition(schritte: number, etappenIdx: number[]): number {
  const gr = [0, ...EXPEDITION.etappen.map((x) => x.bei)];
  const idx = [0, ...etappenIdx];
  const akt = EXPEDITION.etappen.findIndex((x) => schritte < x.bei);
  if (akt < 0) return idx[idx.length - 1];
  return idx[akt] + ((Math.max(0, schritte) - gr[akt]) / (gr[akt + 1] - gr[akt])) * (idx[akt + 1] - idx[akt]);
}
