// Erzeugt src/lib/bp/cotutorKlausuren.ts: fünf Probeklausuren im echten BP-Format aus den CoTutor-Fragen (Wiederholmodus).
// Aufruf: node scripts/cotutor/klausuren.mjs <cotutor-export.json>
// Format wie die echte Klausur (Folien VL 13): nach Themen sortiert, je Frage bis zu 5 Antworten, 1 bis 3 richtig,
// jedes richtige Kreuz 1 Punkt. Jede CoTutor-Frage kommt genau einmal vor, die Antworten stammen alle aus dem CoTutor.
import { readFileSync, writeFileSync } from "node:fs";
import { COTUTOR_KAPITEL } from "./katalog.mjs";

const BEREICH = { 2: "Informationsverarbeitung", 3: "Informationsverarbeitung", 4: "Informationsverarbeitung", 5: "Informationsverarbeitung", 6: "Informationsverarbeitung", 7: "Informationsverarbeitung", 8: "Expertise", 9: "Intelligenz", 10: "Unterricht", 11: "Unterricht", 12: "Lehrkräfte", 13: "Schulsystem", 14: "Schulsystem" };
const ANZAHL = 5;

/** kleiner deterministischer Zufall aus einem Text */
function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}
function mischen(liste, saat) {
  const a = [...liste];
  let s = saat || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const sauber = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const kurz = (s, n = 90) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, "")} …` : s);

/** Der CoTutor hat manche Antworten doppelt (Tippfehler-Varianten): fast gleiche Texte nur einmal nehmen */
const woerter = (s) => new Set(sauber(s).toLowerCase().replace(/[^a-zäöüß0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2));
function fastGleich(a, b) {
  const x = woerter(a), y = woerter(b);
  const gemeinsam = [...x].filter((w) => y.has(w)).length;
  return gemeinsam / Math.max(1, x.size + y.size - gemeinsam) >= 0.8;
}
export function ohneDoppelte(o) {
  const out = [];
  // nur bei gleicher Wertung: „… ist …“ und „… ist nicht …“ sind fast gleich, aber verschieden
  for (const x of o) if (!out.some((y) => sauber(y[0]) === sauber(x[0]) || (!!y[1] === !!x[1] && fastGleich(x[0], y[0])))) out.push(x);
  return out;
}

export function aufgabeBauen(q, kapName) {
  q = { ...q, o: ohneDoppelte(q.o) };
  const h = hash(q.id);
  const richtig = mischen(q.o.filter((o) => o[1]), h);
  const falsch = mischen(q.o.filter((o) => !o[1]), h >>> 3);
  // höchstens 3 richtige wie in der echten Klausur: bei wenigen falschen Antworten dann weniger als 5 Optionen
  const gesamt = Math.min(5, Math.min(3, richtig.length) + falsch.length);
  let k = 1 + (h % Math.min(3, richtig.length));
  k = Math.max(k, gesamt - falsch.length);
  const gewaehlt = mischen([...richtig.slice(0, k).map((o) => ({ o, r: true })), ...falsch.slice(0, gesamt - k).map((o) => ({ o, r: false }))], h >>> 7);
  const r = gewaehlt.flatMap((x, i) => (x.r ? [i] : []));
  const erkl = [
    `Richtig ${r.length === 1 ? "ist" : "sind"}: ${gewaehlt.filter((x) => x.r).map((x) => `„${kurz(sauber(x.o[0])).replace(/[.!?]$/, "")}“`).join(", ")}.`,
    ...gewaehlt.filter((x) => !x.r && x.o[2]).map((x) => `Falsch ist „${kurz(sauber(x.o[0]), 70).replace(/[.!?]$/, "")}“: ${sauber(x.o[2])}`),
  ].join("\n\n");
  return { t: `${BEREICH[q.kap]} · ${kapName}`, f: sauber(q.f), o: gewaehlt.map((x) => sauber(x.o[0])), r, e: erkl };
}

export function klausurenBauen(wdh) {
  const reihenfolge = COTUTOR_KAPITEL.map((k) => k.kap);
  const klausuren = Array.from({ length: ANZAHL }, () => []);
  let versatz = 0;
  for (const k of COTUTOR_KAPITEL) {
    const fragen = mischen(
      wdh.filter((q) => q.kap === k.kap && q.o.some((o) => o[1]) && q.o.some((o) => !o[1])).sort((a, b) => a.id.localeCompare(b.id)),
      hash(`kap${k.kap}`),
    );
    fragen.forEach((q, i) => klausuren[(i + versatz) % ANZAHL].push({ q, kap: k }));
    versatz += fragen.length;
  }
  return klausuren.map((liste, i) => ({
    nr: 6 + i,
    titel: `CoTutor-Klausur ${i + 1}`,
    aufgaben: liste.sort((a, b) => reihenfolge.indexOf(a.q.kap) - reihenfolge.indexOf(b.q.kap)).map(({ q, kap }) => aufgabeBauen(q, kap.name)),
  }));
}

if (process.argv[2]) {
  const daten = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const klausuren = klausurenBauen(daten.wdh);
  const kopf = `// ERZEUGT von scripts/cotutor/klausuren.mjs aus dem CoTutor-Export (${String(daten.stand ?? "").slice(0, 10)}). Nicht von Hand ändern.
// Fünf Probeklausuren Bildungspsychologie im echten Format, nur aus CoTutor-Fragen (Lehrstuhl Münzer, Wiederholmodus).
import type { ProbeKlausurFest } from "../gvwlProbeklausuren.ts";

export const COTUTOR_KLAUSUREN: ProbeKlausurFest[] = `;
  // eine Aufgabe je Zeile: kleine Datei, lesbare Diffs
  const text = `[\n${klausuren.map((k) => ` { "nr": ${k.nr}, "titel": ${JSON.stringify(k.titel)}, "aufgaben": [\n${k.aufgaben.map((a) => `  ${JSON.stringify(a)}`).join(",\n")}\n ] }`).join(",\n")}\n]`;
  writeFileSync(new URL("../../src/lib/bp/cotutorKlausuren.ts", import.meta.url), `${kopf}${text};\n`);
  console.log(klausuren.map((k) => `${k.titel}: ${k.aufgaben.length} Fragen, ${k.aufgaben.reduce((s, a) => s + a.r.length, 0)} Punkte`).join("\n"));
}
