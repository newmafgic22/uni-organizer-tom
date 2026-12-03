import { test } from "node:test";
import assert from "node:assert/strict";
import { pruefLesen, varianteLesen, pruefPrompt } from "../src/lib/rechnen.ts";

test("Rechenweg-Prüfung lesen", () => {
  const r = pruefLesen('```json\n{"bewertung":"teilweise","ergebnis_ok":false,"schritte":[{"nr":1,"ok":true},{"nr":2,"ok":false,"kommentar":"Vorzeichen"}],"feedback":"Fast.","tipp":"Achte aufs Minus."}\n```', "a = 2\n\nb = -3\n");
  assert.equal(r?.bewertung, "teilweise");
  assert.equal(r?.schritte.length, 2);
  assert.equal(r?.schritte[1].ok, false);
  assert.equal(r?.schritte[1].kommentar, "Vorzeichen");
  assert.equal(pruefLesen("{}", ""), null);
});

test("Variante lesen", () => {
  assert.deepEqual(varianteLesen('{"aufgabe":"A","schritte":["x",1],"ergebnis":"5 €"}'), { aufgabe: "A", schritte: ["x"], ergebnis: "5 €" });
  assert.equal(varianteLesen('{"aufgabe":""}'), null);
  assert.match(pruefPrompt({ aufgabe: "A", schritte: [], ergebnis: "1", rechenweg: "x\ny", antwort: "1" }), /2\. y/);
});
