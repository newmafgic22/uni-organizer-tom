import { test } from "node:test";
import assert from "node:assert/strict";
import { abProzent, noteFuer, brauchePunkte, noteAusPunkten, noteText } from "../src/lib/noten.ts";

test("Skala: 50 % = 4,0, 95 % = 1,0", () => {
  assert.equal(abProzent(4.0), 50);
  assert.equal(abProzent(1.0), 95);
  assert.equal(noteFuer(49.9), 5.0);
  assert.equal(noteFuer(50), 4.0);
  assert.equal(noteFuer(72), 2.7);
  assert.equal(noteFuer(100), 1.0);
});

test("Punkte für Wunschnote mit Bonus", () => {
  assert.equal(brauchePunkte({ note: 4.0, max: 30 }), 15);
  assert.equal(brauchePunkte({ note: 1.0, max: 45 }), 43);
  assert.equal(brauchePunkte({ note: 2.0, max: 30, bonus: 3 }), 24 - 3);
  assert.equal(brauchePunkte({ note: 4.0, max: 30, bonus: 20 }), 0);
});

test("Note aus Punkten", () => {
  assert.equal(noteAusPunkten({ punkte: 27, max: 30 }), 1.3);
  assert.equal(noteAusPunkten({ punkte: 14, max: 30, bonus: 1 }), 4.0);
  assert.equal(noteText(2.3), "2,3");
});
