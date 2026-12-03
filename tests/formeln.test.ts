import { test } from "node:test";
import assert from "node:assert/strict";
import { pruefeFormeln, hatFormeln } from "../src/lib/formeln.ts";

test("Formelsammlung wird bereinigt", () => {
  const f = pruefeFormeln(
    {
      gruppen: [
        { titel: "Elastizitäten", formeln: [{ name: "Preiselastizität", formel: "$\\varepsilon = x$", thema: "a", beispiel: { aufgabe: "A", schritte: ["1", 2], ergebnis: "3" } }, { name: "" }] },
        { titel: "leer", formeln: [] },
      ],
    },
    new Set(["b"]),
  );
  assert.equal(f?.gruppen.length, 1);
  assert.equal(f?.gruppen[0].formeln[0].formel, "\\varepsilon = x");
  assert.equal(f?.gruppen[0].formeln[0].thema, undefined);
  assert.deepEqual(f?.gruppen[0].formeln[0].beispiel?.schritte, ["1"]);
  assert.equal(pruefeFormeln({}), null);
  assert.ok(hatFormeln("Grundlagen der Volkswirtschaftslehre"));
  assert.ok(!hatFormeln("Bildungspsychologie"));
});
