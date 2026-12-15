import { test } from "node:test";
import assert from "node:assert/strict";
import { mcBewertung, simErgebnis, maxPunkte, simXp, simSchluessel } from "../src/lib/simulation.ts";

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

test("Simulation startet beim Klausurwechsel neu (eigener Schlüssel je Variante)", () => {
  const k = "kurs-1";
  const alle = [
    simSchluessel({ kursId: k }),
    simSchluessel({ kursId: k, kurz: true }),
    simSchluessel({ kursId: k, festNr: 1 }),
    simSchluessel({ kursId: k, festNr: 2 }),
    simSchluessel({ kursId: k, runde: "r1" }),
    simSchluessel({ kursId: "kurs-2", festNr: 1 }),
  ];
  assert.equal(new Set(alle).size, alle.length);
  // gleiche Variante = gleicher Schlüssel (Zustand bleibt z. B. beim Neuladen der Daten)
  assert.equal(simSchluessel({ kursId: k, festNr: 2 }), simSchluessel({ kursId: k, festNr: 2, kurz: true }));
});
