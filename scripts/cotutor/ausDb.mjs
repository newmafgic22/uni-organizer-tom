// Holt die CoTutor-Wiederholfragen aus einem Lernlauf-Export (modus export:bildungspsych) zurück ins Export-Format
// { wdh: [{id, kap, f, o: [[text, richtig, erklaerung]]}] }, z. B. um die CoTutor-Klausuren neu zu erzeugen.
// Aufruf: node scripts/cotutor/ausDb.mjs <lernlauf-export.json> <ziel.json>
import { readFileSync, writeFileSync } from "node:fs";
import { COTUTOR_KAPITEL } from "./katalog.mjs";

export function wdhAusThemen(themen) {
  const fragen = new Map();
  for (const t of themen) {
    const k = COTUTOR_KAPITEL.find((x) => t.titel === `CoTutor · ${x.name}`);
    if (!k) continue;
    for (const e of t.katalog ?? []) {
      const q = fragen.get(e.cotutor) ?? { id: e.cotutor, kap: k.kap, f: e.frage, o: [] };
      for (const o of e.optionen ?? []) if (!q.o.some((x) => x[0] === o.text)) q.o.push([o.text, o.richtig ? 1 : 0, o.erklaerung ?? ""]);
      fragen.set(e.cotutor, q);
    }
  }
  return [...fragen.values()];
}

if (process.argv[3]) {
  const d = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const wdh = wdhAusThemen(d.kurse.flatMap((k) => k.themen));
  writeFileSync(process.argv[3], JSON.stringify({ stand: new Date().toISOString(), wdh }));
  console.log(`${wdh.length} Fragen, ${wdh.reduce((s, q) => s + q.o.length, 0)} Antworten`);
}
