// Saisonale Events (zeitlich begrenzt). Reine Logik.

export type SpielEvent = { id: string; name: string; emoji: string; start: string; ende: string; text: string; link?: string; farbe: string };

export const EVENTS: SpielEvent[] = [
  {
    id: "endspurt-hws26",
    name: "Klausur-Endspurt",
    emoji: "🔥",
    start: "2026-12-03",
    ende: "2026-12-21",
    text: "Fragen aus dem Fach eurer nächsten Klausur zählen doppelt (×2 XP).",
    farbe: "from-orange-500 to-rose-600",
  },
  {
    id: "advent-26",
    name: "Adventszeit",
    emoji: "🎄",
    start: "2026-12-01",
    ende: "2026-12-26",
    text: "Weihnachts-Skins im Shop: Lichterkette, Schneegestöber, Glöckchen, Weihnachtself und Advent-Sticker. Nur bis 26.12.",
    link: "/shop",
    farbe: "from-emerald-600 to-red-600",
  },
];

export const aktiveEvents = (heute: string) => EVENTS.filter((e) => heute >= e.start && heute <= e.ende);

/** Endspurt: welches Fach zählt an diesem Tag doppelt? (das mit der nächsten Klausur ab diesem Tag) */
export function endspurtFach(tag: string, klausuren: { id: string; tag: string }[]): string | null {
  const e = EVENTS.find((x) => x.id.startsWith("endspurt"));
  if (!e || tag < e.start || tag > e.ende) return null;
  const naechste = klausuren.filter((k) => k.tag >= tag).sort((a, b) => a.tag.localeCompare(b.tag))[0];
  return naechste?.id ?? null;
}
