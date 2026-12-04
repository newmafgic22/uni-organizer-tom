import { test } from "node:test";
import assert from "node:assert/strict";
import { hatSpickzettel, pruefeSpickzettel, verteile, zeichen } from "../src/lib/spickzettel.ts";

test("Spickzettel nur, wo er erlaubt ist", () => {
  assert.equal(hatSpickzettel("Quantitative Methoden [V] (HWS 2026)"), true);
  assert.equal(hatSpickzettel("Analysis"), false);
  assert.equal(hatSpickzettel("Grundlagen der Volkswirtschaftslehre"), false);
});

test("pruefeSpickzettel bereinigt und verwirft Leeres", () => {
  assert.equal(pruefeSpickzettel(null), null);
  assert.equal(pruefeSpickzettel({ bloecke: [] }), null);
  assert.equal(pruefeSpickzettel({ bloecke: [{ titel: "x" }] }), null);
  const s = pruefeSpickzettel({ bloecke: [{ titel: " Lineare Optimierung ", inhalt: "- Zielfunktion $z$" }, { inhalt: "ohne Titel" }, 5] });
  assert.deepEqual(s, { bloecke: [{ titel: "Lineare Optimierung", inhalt: "- Zielfunktion $z$" }] });
  assert.equal(zeichen(s!), 37);
});

test("verteile füllt Spalten der Reihe nach", () => {
  assert.deepEqual(verteile([{ hoehe: 4 }, { hoehe: 4 }, { hoehe: 4 }], 10, 2), [0, 0, 1]);
  assert.equal(verteile([{ hoehe: 6 }, { hoehe: 6 }, { hoehe: 6 }], 10, 2), null);
  assert.equal(verteile([{ hoehe: 11 }], 10, 2), null);
});

test("verteile lässt keine Überschrift allein am Spaltenende", () => {
  assert.deepEqual(verteile([{ hoehe: 8 }, { hoehe: 1, kopf: true }, { hoehe: 3 }], 10, 2), [0, 1, 1]);
  assert.deepEqual(verteile([{ hoehe: 5 }, { hoehe: 1, kopf: true }, { hoehe: 3 }], 10, 2), [0, 0, 0]);
});
