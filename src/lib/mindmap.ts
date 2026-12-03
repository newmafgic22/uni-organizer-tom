// Mindmap pro Fach: aus Gliederung (Kapitel), Themen und den Überschriften der Zusammenfassungen. Ohne KI, sofort da.
import { abschnitte } from "./markdown.ts";

export type Knoten = { id: string; titel: string; link?: string; kinder: Knoten[] };
export { anordnen, type Platz } from "./mindmapLayout.ts";

const sauber = (t: string) =>
  t
    .replace(/^\s*(\d+(\.\d+)*[.)]?|[IVX]+\.)\s+/, "")
    .replace(/\s*\(.*?\)\s*$/, "")
    .trim();

const AUSLASSEN = /wichtigste|klausurfokus|überblick|zusammenfassung|lernziele|selbsttest|quellen|literatur|merksätze|typische fehler|fragen/i;

/** Thema → Unterknoten aus ## und ### der Zusammenfassung */
export function themaKnoten(t: { id: string; titel: string; zusammenfassung?: string | null }, maxH2 = 8, maxH3 = 5): Knoten {
  const liste = abschnitte(t.zusammenfassung ?? "").filter((a) => a.ebene >= 2 && !AUSLASSEN.test(a.titel));
  const kinder: Knoten[] = [];
  let h2: Knoten | null = null;
  for (const a of liste) {
    const k: Knoten = { id: `${t.id}#${a.id}`, titel: sauber(a.titel), link: `/lernen/${t.id}?tab=zusammenfassung#${a.id}`, kinder: [] };
    if (a.ebene === 2) {
      if (kinder.length >= maxH2) {
        h2 = null;
        continue;
      }
      kinder.push(k);
      h2 = k;
    } else if (h2 && h2.kinder.length < maxH3) h2.kinder.push(k);
  }
  return { id: t.id, titel: sauber(t.titel), link: `/lernen/${t.id}`, kinder };
}

/** Ganzes Fach: Kapitel → Themen → Abschnitte */
export function fachKnoten(f: {
  id: string;
  name: string;
  kapitel: { nr: number; titel: string; liste: { id: string; titel: string; zusammenfassung?: string | null }[] }[];
  rest: { id: string; titel: string; zusammenfassung?: string | null }[];
}): Knoten {
  const kinder: Knoten[] = f.kapitel.map((k) => ({ id: `kap-${k.nr}`, titel: k.titel, link: `/lernen/fach/${f.id}/${k.nr}`, kinder: k.liste.map((t) => themaKnoten(t)) }));
  if (f.rest.length) {
    if (kinder.length) kinder.push({ id: "rest", titel: "Weitere Themen", kinder: f.rest.map((t) => themaKnoten(t)) });
    else kinder.push(...f.rest.map((t) => themaKnoten(t)));
  }
  return { id: f.id, titel: f.name, link: `/lernen/fach/${f.id}`, kinder };
}

