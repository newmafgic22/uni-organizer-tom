// Formelsammlung je Fach (vom Lernlauf aus den Zusammenfassungen geschrieben, in courses.formeln).

export type Rechnung = { aufgabe: string; schritte: string[]; ergebnis: string };
export type Formel = {
  name: string;
  /** LaTeX ohne $ */
  formel: string;
  /** Bedeutung der Zeichen, Markdown */
  zeichen?: string;
  /** wann man sie braucht */
  wann?: string;
  falle?: string;
  beispiel?: Rechnung;
  uebung?: Rechnung;
  thema?: string;
  /** Altklausur-Häufigkeit: a = Aufgaben, die die Formel brauchen, k = Altklausuren, in denen sie vorkam */
  alt?: { a: number; k: number };
};
export type FormelGruppe = { titel: string; formeln: Formel[] };
/** Grundlage der Altklausur-Häufigkeit: echte Altklausuren (ohne Übungsblätter), Stand der Zuordnung */
export type Zaehlung = { klausuren: number; ids: string[]; stand: string };
export type Formelsammlung = { gruppen: FormelGruppe[]; zaehlung?: Zaehlung; zaehlung_versuch?: string };

/** Fächer mit Formeln (die anderen bekommen keine Formelsammlung) */
export const hatFormeln = (fach: string) => /volkswirtschaft|analysis|quantitative|finanzmathematik/i.test(fach);

const text = (v: unknown, max = 3000) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

function rechnung(x: unknown): Rechnung | undefined {
  if (!x || typeof x !== "object") return undefined;
  const r = x as Record<string, unknown>;
  const aufgabe = text(r.aufgabe);
  const ergebnis = text(r.ergebnis, 500);
  const schritte = (Array.isArray(r.schritte) ? r.schritte : []).map((s) => text(s, 1500)).filter(Boolean).slice(0, 12) as string[];
  return aufgabe && ergebnis ? { aufgabe, schritte, ergebnis } : undefined;
}

/** Prüft und bereinigt eine Formelsammlung (vom Lernlauf oder aus der Datenbank) */
export function pruefeFormeln(x: unknown, themen?: Set<string>): Formelsammlung | null {
  if (!x || typeof x !== "object") return null;
  const g = (x as Record<string, unknown>).gruppen;
  if (!Array.isArray(g)) return null;
  const gruppen = g
    .map((gr) => {
      const r = (gr ?? {}) as Record<string, unknown>;
      const formeln = (Array.isArray(r.formeln) ? r.formeln : [])
        .map((f) => {
          const o = (f ?? {}) as Record<string, unknown>;
          const name = text(o.name, 120);
          const formel = text(o.formel, 1000)?.replace(/^\$+|\$+$/g, "");
          if (!name || !formel) return null;
          const thema = text(o.thema, 60);
          return {
            name,
            formel,
            zeichen: text(o.zeichen),
            wann: text(o.wann, 600),
            falle: text(o.falle, 600),
            beispiel: rechnung(o.beispiel),
            uebung: rechnung(o.uebung),
            thema: thema && (!themen || themen.has(thema)) ? thema : undefined,
            alt: haeufigkeit(o.alt),
          } satisfies Formel;
        })
        .filter((f): f is NonNullable<typeof f> => !!f)
        .slice(0, 40);
      return { titel: text(r.titel, 100) ?? "Formeln", formeln };
    })
    .filter((gr) => gr.formeln.length)
    .slice(0, 12);
  if (!gruppen.length) return null;
  const r = x as Record<string, unknown>;
  const z = (r.zaehlung ?? null) as Record<string, unknown> | null;
  const zaehlung =
    z && Number.isInteger(z.klausuren) && (z.klausuren as number) > 0 && Array.isArray(z.ids)
      ? { klausuren: z.klausuren as number, ids: (z.ids as unknown[]).filter((i): i is string => typeof i === "string").slice(0, 200), stand: String(z.stand ?? "") }
      : undefined;
  const versuch = typeof r.zaehlung_versuch === "string" ? r.zaehlung_versuch : undefined;
  return { gruppen, ...(zaehlung ? { zaehlung } : {}), ...(versuch ? { zaehlung_versuch: versuch } : {}) };
}

function haeufigkeit(x: unknown): Formel["alt"] {
  if (!x || typeof x !== "object") return undefined;
  const { a, k } = x as Record<string, unknown>;
  return Number.isInteger(a) && Number.isInteger(k) && (a as number) >= 0 && (k as number) >= 0 ? { a: a as number, k: k as number } : undefined;
}

/** Neue Formelsammlung vom Lernlauf: alte Häufigkeiten gelten nicht mehr (werden danach neu zugeordnet) */
export function ohneZaehlung(f: Formelsammlung): Formelsammlung {
  return { gruppen: f.gruppen.map((g) => ({ ...g, formeln: g.formeln.map((f) => {
      const r = { ...f };
      delete r.alt;
      return r;
    }) })) };
}

/** Kennung einer Formel für Zuordnung und Rechentrainer: "<Gruppe>-<Formel>" (ab 0) */
export const formelId = (gi: number, fi: number) => `${gi}-${fi}`;

/** Kennung einer Altklausur-Aufgabe für die Zuordnung: "K03-07" (Klausur 3, Aufgabe 7, beides ab 1) */
export const aufgabeId = (k: number, n: number) => `K${String(k).padStart(2, "0")}-${String(n).padStart(2, "0")}`;

/**
 * Zuordnung aus dem Lernlauf übernehmen: { "<Formel-ID>": ["K03-07", …] }.
 * Unbekannte Formeln und Aufgaben fallen weg; je Formel zählen die Aufgaben (a) und die verschiedenen Altklausuren (k).
 * aufgabenJe: Zahl der Aufgaben je Altklausur, in der Reihenfolge der IDs (K01 = aufgabenJe[0]).
 */
export function zaehlungUebernehmen(s: Formelsammlung, zuordnung: unknown, ids: string[], aufgabenJe: number[], stand = new Date().toISOString()): Formelsammlung {
  const z = (zuordnung && typeof zuordnung === "object" ? zuordnung : {}) as Record<string, unknown>;
  const gruppen = s.gruppen.map((g, gi) => ({
    ...g,
    formeln: g.formeln.map((f, fi) => {
      const liste = Array.isArray(z[formelId(gi, fi)]) ? (z[formelId(gi, fi)] as unknown[]) : [];
      const gueltig = new Set<string>();
      for (const x of liste) {
        const m = typeof x === "string" ? x.trim().match(/^K(\d{1,3})-(\d{1,3})$/i) : null;
        if (!m) continue;
        const k = Number(m[1]);
        const n = Number(m[2]);
        if (k >= 1 && k <= ids.length && n >= 1 && n <= (aufgabenJe[k - 1] ?? 0)) gueltig.add(aufgabeId(k, n));
      }
      const klausuren = new Set([...gueltig].map((x) => x.split("-")[0]));
      return { ...f, alt: { a: gueltig.size, k: klausuren.size } };
    }),
  }));
  return { gruppen, zaehlung: { klausuren: ids.length, ids, stand } };
}

/** Wie oft die Formel im Schnitt pro Altklausur gebraucht wurde (Aufgaben je Klausur) */
export const schnittProKlausur = (f: Formel, z: Zaehlung | undefined) => (z && f.alt ? f.alt.a / z.klausuren : 0);

/** Suche wie im Glossar: Name vor Gruppe vor Erklärungen und Formel */
export function sucheFormeln<T extends { name: string; gruppe: string; text: string }>(alle: T[], frage: string): T[] {
  const q = frage.trim().toLowerCase();
  if (!q) return alle;
  const rang = (e: T) => {
    const n = e.name.toLowerCase();
    if (n.startsWith(q)) return 0;
    if (n.includes(q)) return 1;
    if (e.gruppe.toLowerCase().includes(q)) return 2;
    if (e.text.toLowerCase().includes(q)) return 3;
    return 9;
  };
  return alle
    .map((e, i) => [rang(e), i, e] as const)
    .filter(([r]) => r < 9)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map(([, , e]) => e);
}
