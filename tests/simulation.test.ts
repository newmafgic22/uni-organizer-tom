import { test } from "node:test";
import assert from "node:assert/strict";
import { mcBewertung, simErgebnis, maxPunkte, simXp } from "../src/lib/simulation.ts";

test("MC-Bewertung", () => {
  const eine = [{ richtig: false }, { richtig: true }, { richtig: false }, { richtig: false }];
  assert.equal(mcBewertung(eine, [1]), "richtig");
  assert.equal(mcBewertung(eine, [1, 2]), "falsch");
  assert.equal(mcBewertung(eine, []), "falsch");
  const mehr = [{ richtig: true }, { richtig: true }, { richtig: false }, { richtig: false }];
  assert.equal(mcBewertung(mehr, [0]), "teilweise");
  assert.equal(mcBewertung(mehr, [0, 1]), "richtig");
});

test("Ergebnis mit Note", () => {
  const e = simErgebnis([
    { b: "richtig", max: 1 },
    { b: "teilweise", max: 2 },
    { b: "falsch", max: 1 },
  ]);
  assert.equal(e.gesamt, 4);
  assert.equal(e.punkte, 2);
  assert.equal(e.note, 4.0);
  assert.equal(maxPunkte({ optionen: [1, 2] }), 1);
  assert.equal(maxPunkte({ afb: 3 }), 3);
  assert.equal(simXp(80), 80);
});
