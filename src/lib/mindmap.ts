// Mindmap pro Fach: aus Gliederung (Kapitel), Themen und den Überschriften der Zusammenfassungen. Ohne KI, sofort da.
import { abschnitte } from "./markdown.ts";

export type Knoten = { id: string; titel: string; link?: string; kinder: Knoten[] };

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

export type Platz = { k: Knoten; x: number; y: number; tiefe: number; ast: number; eltern?: Platz; offen: boolean; versteckt: number };

/** Baum von links nach rechts anordnen: Blätter untereinander, Eltern mittig zu ihren Kindern. `zu` = eingeklappte Knoten. */
export function anordnen(wurzel: Knoten, zu: Set<string>, abstandX = 230, abstandY = 34): { plaetze: Platz[]; breite: number; hoehe: number } {
  const plaetze: Platz[] = [];
  let zeile = 0;
  const geh = (k: Knoten, tiefe: number, ast: number, eltern?: Platz): Platz => {
    const offen = !zu.has(k.id);
    const p: Platz = { k, x: tiefe * abstandX, y: 0, tiefe, ast, eltern, offen, versteckt: offen ? 0 : zaehle(k) };
    plaetze.push(p);
    const kinder = offen ? k.kinder : [];
    if (!kinder.length) p.y = zeile++ * abstandY;
    else {
      const ps = kinder.map((c, i) => geh(c, tiefe + 1, tiefe === 0 ? i : ast, p));
      p.y = (ps[0].y + ps[ps.length - 1].y) / 2;
    }
    return p;
  };
  geh(wurzel, 0, 0);
  const tief = Math.max(...plaetze.map((p) => p.tiefe));
  return { plaetze, breite: (tief + 1) * abstandX, hoehe: Math.max(1, zeile) * abstandY };
}

function zaehle(k: Knoten): number {
  return k.kinder.reduce((a, c) => a + 1 + zaehle(c), 0);
}
