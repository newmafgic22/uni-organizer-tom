// Lernzeit-Statistik: wann wird gelernt und wann sitzt es am besten (Wochentag × Uhrzeit, deutsche Zeit).

export type Zelle = { n: number; richtig: number; teilweise: number };
export type Heatmap = { zellen: Zelle[][]; maxN: number; proStunde: Zelle[]; proTag: Zelle[] };

const fmt = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", weekday: "short", hour: "2-digit", hourCycle: "h23" });
const TAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

/** Wochentag (0 = Montag) und Stunde in deutscher Zeit */
export function tagStunde(iso: string): [number, number] {
  const teile = fmt.formatToParts(new Date(iso));
  const tag = TAGE.indexOf((teile.find((t) => t.type === "weekday")?.value ?? "Mo").replace(".", ""));
  const stunde = Number(teile.find((t) => t.type === "hour")?.value ?? 0) % 24;
  return [Math.max(0, tag), stunde];
}

const leer = (): Zelle => ({ n: 0, richtig: 0, teilweise: 0 });

export function heatmap(antworten: { created_at: string; bewertung: string }[]): Heatmap {
  const zellen = Array.from({ length: 7 }, () => Array.from({ length: 24 }, leer));
  const proStunde = Array.from({ length: 24 }, leer);
  const proTag = Array.from({ length: 7 }, leer);
  for (const a of antworten) {
    const [t, h] = tagStunde(a.created_at);
    for (const z of [zellen[t][h], proStunde[h], proTag[t]]) {
      z.n++;
      if (a.bewertung === "richtig") z.richtig++;
      else if (a.bewertung === "teilweise") z.teilweise++;
    }
  }
  return { zellen, maxN: Math.max(1, ...zellen.flat().map((z) => z.n)), proStunde, proTag };
}

export const quote = (z: Zelle) => (z.n ? (z.richtig + z.teilweise / 2) / z.n : 0);

/** Zeitfenster (3 Stunden) mit der besten Trefferquote, nur mit genug Antworten */
export function besteZeit(proStunde: Zelle[], mindestens = 30): { von: number; bis: number; quote: number; n: number } | null {
  let best: { von: number; bis: number; quote: number; n: number } | null = null;
  for (let h = 0; h < 24; h++) {
    const z = [0, 1, 2].map((d) => proStunde[(h + d) % 24]).reduce((a, x) => ({ n: a.n + x.n, richtig: a.richtig + x.richtig, teilweise: a.teilweise + x.teilweise }), leer());
    if (z.n < mindestens) continue;
    const q = quote(z);
    if (!best || q > best.quote) best = { von: h, bis: (h + 3) % 24, quote: q, n: z.n };
  }
  return best;
}

export const TAG_NAMEN = TAGE;
