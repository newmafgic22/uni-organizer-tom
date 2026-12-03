// Anordnung der Mindmap (ohne Markdown, damit sie im Browser klein bleibt)
import type { Knoten } from "./mindmap.ts";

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
