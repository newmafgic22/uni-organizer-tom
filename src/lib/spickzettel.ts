// Spickzettel-Vorschlag (Cheat Sheet) je Fach: vom Lernlauf geschrieben, in courses.spickzettel.
// Nur für Fächer, in denen ein Spickzettel in der Klausur erlaubt ist.

export type SpickBlock = { titel: string; inhalt: string };
export type Spickzettel = { bloecke: SpickBlock[] };

/** Regeln je Fach: wie viele A4-Seiten erlaubt sind (Quelle: Orga-Folien, siehe Steckbrief) */
const ERLAUBT: { passt: RegExp; seiten: number; regel: string }[] = [
  { passt: /quantitative/i, seiten: 2, regel: "Erlaubt sind 2 Einzelseiten oder 1 Blatt beidseitig, handschriftlich (am iPad geschrieben und ausgedruckt geht auch). Kein Taschenrechner." },
];

export const spickRegel = (fach: string) => ERLAUBT.find((e) => e.passt.test(fach)) ?? null;
/** Fächer, in denen ein Spickzettel erlaubt ist */
export const hatSpickzettel = (fach: string) => !!spickRegel(fach);

/** Obergrenze für den Text: mehr passt auch in kleinster Schrift nicht lesbar auf 2 Seiten */
export const MAX_ZEICHEN = 16000;

const text = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

/** Prüft und bereinigt einen Spickzettel (vom Lernlauf oder aus der Datenbank) */
export function pruefeSpickzettel(x: unknown): Spickzettel | null {
  if (!x || typeof x !== "object") return null;
  const b = (x as Record<string, unknown>).bloecke;
  if (!Array.isArray(b)) return null;
  const bloecke = b
    .map((bl) => {
      const r = (bl ?? {}) as Record<string, unknown>;
      const titel = text(r.titel, 80);
      const inhalt = text(r.inhalt, 4000);
      return titel && inhalt ? { titel, inhalt } : null;
    })
    .filter((bl): bl is SpickBlock => !!bl)
    .slice(0, 30);
  return bloecke.length ? { bloecke } : null;
}

export const zeichen = (s: Spickzettel) => s.bloecke.reduce((a, b) => a + b.titel.length + b.inhalt.length, 0);

/**
 * Verteilt Stücke (Höhen in beliebiger Einheit) der Reihe nach auf Spalten gleicher Höhe.
 * Überschriften (kopf) bleiben bei ihrem ersten Stück. Gibt je Stück die Spaltennummer zurück,
 * oder null, wenn mehr als maxSpalten gebraucht würden.
 */
export function verteile(stuecke: { hoehe: number; kopf?: boolean }[], spaltenHoehe: number, maxSpalten: number): number[] | null {
  const out: number[] = [];
  let spalte = 0;
  let voll = 0;
  for (let i = 0; i < stuecke.length; i++) {
    const s = stuecke[i];
    // eine Überschrift braucht Platz für sich und das nächste Stück
    const bedarf = s.kopf && stuecke[i + 1] ? s.hoehe + stuecke[i + 1].hoehe : s.hoehe;
    if (voll > 0 && voll + bedarf > spaltenHoehe) {
      spalte++;
      voll = 0;
    }
    if (spalte >= maxSpalten || s.hoehe > spaltenHoehe) return null;
    out.push(spalte);
    voll += s.hoehe;
  }
  return out;
}
