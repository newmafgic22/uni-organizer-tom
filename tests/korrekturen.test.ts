import { test } from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { KORREKTUR_FRAGEN, KORREKTUR_TEXTE, korrigiere, korrigiereFach } from "../src/lib/korrekturen.ts";
import type { KatalogFrage } from "../src/lib/lernen.ts";

const QM = "CC 303 Quantitative Methoden VL [V] (HWS 2026)";
const frage = (antwort: string): KatalogFrage => ({ frage: "Schaufenster?", antwort, afb: 3 });

test("Korrektur greift einmal, danach nicht mehr, und Anzahl und Reihenfolge bleiben", () => {
  const katalog = Array.from({ length: 27 }, (_, i) => frage(i === 26 ? "Gewinn $360$ (in 1.000 €)" : `Antwort ${i}`));
  const neu = korrigiere({ kurs: QM, titel: "Woche 6  Übung & Tutorium", zusammenfassung: "Text", katalog })!;
  assert.equal(neu.anzahl, 1);
  assert.equal(neu.katalog!.length, 27);
  assert.match(neu.katalog![26].antwort, /380/);
  assert.equal(neu.katalog![26].frage, "Schaufenster?");
  assert.deepEqual(neu.katalog!.slice(0, 26), katalog.slice(0, 26));
  assert.equal(korrigiere({ kurs: QM, ...neu }), null);
});

test("Andere Fächer und Themen bleiben unberührt", () => {
  const katalog = Array.from({ length: 27 }, () => frage("Gewinn $360$"));
  assert.equal(korrigiere({ kurs: "Analysis [V]", titel: "Woche 6  Übung & Tutorium", zusammenfassung: null, katalog }), null);
  assert.equal(korrigiere({ kurs: QM, titel: "Woche 5  Übung & Tutorium", zusammenfassung: null, katalog }), null);
  assert.equal(korrigiere({ kurs: QM, titel: "Woche 6  Übung & Tutorium", zusammenfassung: null, katalog: null }), null);
});

test("Neue Auswahlfragen haben genau eine richtige Antwort", () => {
  for (const k of KORREKTUR_FRAGEN)
    if (k.felder.optionen) assert.equal(k.felder.optionen.filter((o) => o.richtig).length, 1, `${k.titel} ${k.nr}`);
});

test("Alle Formeln in den Korrekturen lassen sich setzen", () => {
  const texte = (x: unknown): string[] => (typeof x === "string" ? [x] : x && typeof x === "object" ? Object.values(x).flatMap(texte) : []);
  for (const text of texte(KORREKTUR_TEXTE)) {
    const teile = text.split("$");
    assert.equal(teile.length % 2, 1, text);
    teile.forEach((f, i) => {
      if (i % 2) katex.renderToString(f, { throwOnError: true, strict: "error" });
    });
  }
});

test("Übungsaufgaben und Karteikarten werden mitkorrigiert", () => {
  const aufgaben = [{ aufgabe: "Schaufenster", loesung: String.raw`(b) $x_3=x_4=x_6=x_8=1$, Gewinn 360.`, afb: 3 as const }];
  const neu = korrigiere({ kurs: QM, titel: "Woche 6  Übung & Tutorium", zusammenfassung: null, katalog: null, aufgaben, karten: null })!;
  assert.match(neu.aufgaben![0].loesung, /x_2=x_3=x_4=x_8=1.*380/);
  assert.equal(neu.katalog, null);
  assert.equal(korrigiere({ kurs: QM, ...neu }), null);
  const karten = [{ vorne: "min", hinten: String.raw`$f=2x-3$ auf $[0,5]$: $x^*=5$, Wert 7 bzw. $-7$` }];
  const k = korrigiere({ kurs: QM, titel: "Woche 4  Übung & Tutorium", zusammenfassung: null, katalog: null, karten })!;
  assert.match(k.karten![0].hinten, /x\^\*=0/);
});

test("Schaufenster: 380 ist wirklich das Optimum", () => {
  const g = [70, 100, 50, 140, 100, 80, 140, 90], b = [2, 3, 2, 4, 1, 2, 1, 1];
  let best = { wert: -1, wahl: "" };
  for (let m = 0; m < 256; m++) {
    const x = g.map((_, i) => (m >> i) & 1);
    const summe = (w: number[]) => w.reduce((s, v, i) => s + v * x[i], 0);
    const ok = x[2] + x[5] + x[6] + x[7] >= 2 && x[2] === x[3] && x[4] + x[6] === 0 && summe(b) <= 10 && 4 * (x[2] + x[5]) >= summe(g.map(() => 1));
    if (ok && summe(g) > best.wert) best = { wert: summe(g), wahl: x.join("") };
  }
  assert.deepEqual(best, { wert: 380, wahl: "01110001" });
});

test("Formelsammlung und Spickzettel: b ≥ 0 wird ergänzt, danach ändert sich nichts mehr", () => {
  const alt = { bloecke: [{ titel: "LP", inhalt: String.raw`- **Standardmax**: $\max c^Tx$ u.d.N. $Ax\le b,\ x\ge0$.` }] };
  const neu = korrigiereFach(QM, alt)!;
  assert.match(neu.inhalt.bloecke[0].inhalt, /b\\ge0/);
  assert.equal(korrigiereFach(QM, neu.inhalt), null);
  assert.equal(korrigiereFach("Analysis [V]", alt), null);
  assert.equal(korrigiereFach(QM, null), null);
});
