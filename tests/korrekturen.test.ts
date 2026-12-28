import { test } from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { KORREKTUR_FRAGEN, KORREKTUR_TEXTE, korrigiere } from "../src/lib/korrekturen.ts";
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
