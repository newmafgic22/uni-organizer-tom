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
};
export type FormelGruppe = { titel: string; formeln: Formel[] };
export type Formelsammlung = { gruppen: FormelGruppe[] };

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
          } satisfies Formel;
        })
        .filter((f): f is NonNullable<typeof f> => !!f)
        .slice(0, 40);
      return { titel: text(r.titel, 100) ?? "Formeln", formeln };
    })
    .filter((gr) => gr.formeln.length)
    .slice(0, 12);
  return gruppen.length ? { gruppen } : null;
}
