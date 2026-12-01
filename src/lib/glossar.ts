// Glossar: Fachbegriffe über alle Kurse. Reine Funktionen (ohne Datenbank), damit sie testbar sind.

export type FachTag = { fach: string; zusatz?: string };
export type Eintrag = {
  id?: string;
  slug: string;
  begriff: string;
  synonyme: string[];
  kurz: string;
  definition: string;
  faecher: FachTag[];
  themen: string[];
};
export type BegriffKurz = Pick<Eintrag, "slug" | "begriff" | "synonyme">;

/** Vergleichsschlüssel: klein, nur Buchstaben und Ziffern ("Preis-Elastizität" = "Preiselastizität") */
export const schluessel = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}]+/gu, "");

/** URL-Teil für die Begriffsseite */
export const begriffSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70) || "begriff";

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const liste = (v: unknown) => (Array.isArray(v) ? v.map(text).filter(Boolean) : []);

/** Was der Lernlauf liefert: neue Begriffe (mit kurz + definition) oder vorhandene (nur begriff, ggf. zusatz) */
export type RohEintrag = { begriff: string; synonyme: string[]; kurz: string; definition: string; zusatz: string };

export function pruefeRoh(x: unknown): RohEintrag[] {
  const arr = Array.isArray(x) ? x : x && typeof x === "object" && Array.isArray((x as { begriffe?: unknown }).begriffe) ? (x as { begriffe: unknown[] }).begriffe : [];
  return arr
    .filter((e): e is Record<string, unknown> => !!e && typeof e === "object")
    .map((e) => ({ begriff: text(e.begriff), synonyme: liste(e.synonyme), kurz: text(e.kurz), definition: text(e.definition), zusatz: text(e.zusatz) }))
    .filter((e) => schluessel(e.begriff).length >= 2);
}

/**
 * Ordnet die Begriffe eines Lernlauf-Ergebnisses ins Glossar ein.
 * Vorhandener Begriff (gleicher Name oder Synonym): bekommt das Fach als Tag (+ fachspezifischen Zusatz), neue Synonyme und Themen.
 * Neuer Begriff: wird angelegt, wenn kurz und definition da sind.
 */
export function einordnen(vorhanden: Eintrag[], roh: RohEintrag[], fach: string, themen: string[]) {
  const alle = vorhanden.map((e) => ({ ...e, synonyme: [...e.synonyme], faecher: e.faecher.map((f) => ({ ...f })), themen: [...e.themen] }));
  const geaendert = new Set<Eintrag>();
  const neu = new Set<Eintrag>();
  const finde = (namen: string[]) => {
    const ks = new Set(namen.map(schluessel).filter(Boolean));
    return alle.find((e) => [e.begriff, ...e.synonyme].some((n) => ks.has(schluessel(n))));
  };
  const slugs = new Set(alle.map((e) => e.slug));
  for (const r of roh) {
    const e = finde([r.begriff, ...r.synonyme]);
    if (e) {
      const f = e.faecher.find((x) => x.fach === fach);
      if (!f) e.faecher.push(r.zusatz ? { fach, zusatz: r.zusatz } : { fach });
      else if (r.zusatz && !f.zusatz) f.zusatz = r.zusatz;
      const namen = new Set([e.begriff, ...e.synonyme].map(schluessel));
      for (const s of [r.begriff, ...r.synonyme]) {
        if (namen.has(schluessel(s))) continue;
        e.synonyme.push(s);
        namen.add(schluessel(s));
      }
      for (const t of themen) if (!e.themen.includes(t)) e.themen.push(t);
      if (!neu.has(e)) geaendert.add(e);
      continue;
    }
    if (r.kurz.length < 15 || r.definition.length < 40) continue;
    let slug = begriffSlug(r.begriff);
    for (let i = 2; slugs.has(slug); i++) slug = `${begriffSlug(r.begriff)}-${i}`;
    slugs.add(slug);
    const eintrag: Eintrag = {
      slug,
      begriff: r.begriff,
      synonyme: [...new Map(r.synonyme.filter((s) => schluessel(s) !== schluessel(r.begriff)).map((s) => [schluessel(s), s])).values()],
      kurz: r.kurz,
      definition: r.definition,
      faecher: [r.zusatz ? { fach, zusatz: r.zusatz } : { fach }],
      themen: [...themen],
    };
    alle.push(eintrag);
    neu.add(eintrag);
  }
  return { neu: [...neu], geaendert: [...geaendert] };
}

// ---------- Verlinken im HTML ----------

const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export type Verlinker = { re: RegExp; slugs: Map<string, string> } | null;

/** Abkürzungen wie BIP oder AFB nur in genau dieser Schreibweise, sonst darf der erste Buchstabe groß oder klein sein */
const istAbkuerzung = (s: string) => /^[\p{Lu}\p{N}]{2,6}s?$/u.test(s) && /\p{Lu}.*\p{Lu}/u.test(s);

/** Baut aus allen Begriffen (und Synonymen) einen Suchausdruck. Längere Begriffe gewinnen ("Preiselastizität der Nachfrage" vor "Nachfrage"). */
export function baueVerlinker(begriffe: BegriffKurz[]): Verlinker {
  const slugs = new Map<string, string>();
  const formen: string[] = [];
  for (const b of begriffe) {
    for (const [i, n] of [b.begriff, ...b.synonyme].entries()) {
      const name = n.trim();
      if (name.length < 3 && !istAbkuerzung(name)) continue;
      // Synonyme, die nur ein kleingeschriebenes Wort sind (Adjektive wie "effizient", "langfristig"), würden Alltagstext verlinken
      if (i > 0 && /^\p{Ll}[\p{L}-]*$/u.test(name)) continue;
      const k = name.toLowerCase();
      if (slugs.has(k)) continue;
      slugs.set(k, b.slug);
      formen.push(name);
    }
  }
  if (!formen.length) return null;
  formen.sort((a, b) => b.length - a.length);
  const teile = formen.map((f) => {
    const e = escRe(escHtml(f)).replace(/\s+/g, "\\s+");
    if (istAbkuerzung(f)) return e;
    const erst = f[0];
    const gross = erst.toUpperCase();
    const klein = erst.toLowerCase();
    return gross !== klein ? `[${escRe(gross)}${escRe(klein)}]${escRe(escHtml(f.slice(1))).replace(/\s+/g, "\\s+")}` : e;
  });
  // deutsche Endungen (Mehrzahl, Genitiv) dürfen dranhängen: Märkte nicht, aber Nachfrage-n, Marktes, Kosten
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(${teile.join("|")})(?:s|es|n|en|e|er|ern|ns)?(?![\\p{L}\\p{N}])`, "gu");
  return { re, slugs };
}

const NIE = new Set(["a", "h1", "h2", "h3", "h4", "h5", "h6", "code", "pre", "script", "style", "button", "summary", "label", "svg", "math", "textarea"]);
const LEER = new Set(["br", "img", "hr", "input", "meta", "link", "wbr", "col", "area", "source"]);

/**
 * Verlinkt Fachbegriffe in fertigem HTML (jedes Vorkommen, Wunsch Tom).
 * Nicht in Überschriften, Links, Code und Formeln (KaTeX, data-tex). `ohne`: Begriff der aktuellen Begriffsseite.
 */
export function verlinken(html: string, v: Verlinker, ohne?: string): string {
  if (!v) return html;
  const stapel: { tag: string; aus: boolean }[] = [];
  let aus = 0;
  return html.replace(/<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>|[^<]+|</g, (tok, tag?: string) => {
    if (tag) {
      const name = tag.toLowerCase();
      if (tok.startsWith("</")) {
        const i = stapel.map((s) => s.tag).lastIndexOf(name);
        if (i >= 0) {
          for (const s of stapel.splice(i)) if (s.aus) aus--;
        }
        return tok;
      }
      if (LEER.has(name) || tok.endsWith("/>")) return tok;
      const ausHier = NIE.has(name) || /\bclass="[^"]*\bkatex\b/.test(tok) || /\sdata-tex=/.test(tok) || /\sdata-kein-glossar\b/.test(tok);
      stapel.push({ tag: name, aus: ausHier });
      if (ausHier) aus++;
      return tok;
    }
    if (aus > 0 || tok.startsWith("<!--") || tok === "<") return tok;
    return tok.replace(v.re, (treffer, wort: string) => {
      const slug = v.slugs.get(wort.replace(/\s+/g, " ").toLowerCase().replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">"));
      if (!slug || slug === ohne) return treffer;
      return `<a href="/lernen/glossar/${slug}" class="begriff" data-begriff="${slug}">${treffer}</a>`;
    });
  });
}

/** Suche im Glossar: Treffer im Begriff zuerst, dann Synonyme, dann Text */
export function sucheBegriffe<T extends { begriff: string; synonyme: string[]; kurz: string }>(alle: T[], frage: string): T[] {
  const q = frage.trim().toLowerCase();
  if (!q) return alle;
  const rang = (e: T) => {
    const b = e.begriff.toLowerCase();
    if (b.startsWith(q)) return 0;
    if (b.includes(q)) return 1;
    if (e.synonyme.some((s) => s.toLowerCase().includes(q))) return 2;
    if (e.kurz.toLowerCase().includes(q)) return 3;
    return 9;
  };
  return alle
    .map((e) => [rang(e), e] as const)
    .filter(([r]) => r < 9)
    .sort((a, b) => a[0] - b[0])
    .map(([, e]) => e);
}
