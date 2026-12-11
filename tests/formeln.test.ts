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

test("Altklausur-Häufigkeit: Zuordnung prüfen und zählen, bleibt beim Laden erhalten", async () => {
  const { pruefeFormeln, zaehlungUebernehmen, ohneZaehlung, schnittProKlausur } = await import("../src/lib/formeln.ts");
  const s = pruefeFormeln({ gruppen: [{ titel: "A", formeln: [{ name: "Elastizität", formel: "e" }, { name: "Rente", formel: "r" }] }, { titel: "B", formeln: [{ name: "BIP", formel: "b" }] }] })!;
  const z = zaehlungUebernehmen(
    s,
    { "0-0": ["K01-02", "K01-02", "K02-01", "K03-09", "quatsch", "K09-01"], "1-0": ["k2-3"], "5-5": ["K01-01"] },
    ["t1", "t2", "t3"],
    [5, 4, 3],
    "2026-12-11",
  );
  const [el, rente] = z.gruppen[0].formeln;
  assert.deepEqual(el.alt, { a: 2, k: 2 }); // doppelte, Aufgabe 9 von 3 und Klausur 9 fallen weg
  assert.deepEqual(rente.alt, { a: 0, k: 0 });
  assert.deepEqual(z.gruppen[1].formeln[0].alt, { a: 1, k: 1 }); // "k2-3" wird erkannt
  assert.deepEqual(z.zaehlung, { klausuren: 3, ids: ["t1", "t2", "t3"], stand: "2026-12-11" });
  assert.equal(schnittProKlausur(el, z.zaehlung), 2 / 3);
  // aus der Datenbank geladen bleibt alles erhalten, eine neue Sammlung startet ohne Zählung
  const geladen = pruefeFormeln(JSON.parse(JSON.stringify(z)))!;
  assert.deepEqual(geladen.zaehlung, z.zaehlung);
  assert.deepEqual(geladen.gruppen[0].formeln[0].alt, { a: 2, k: 2 });
  const neu = ohneZaehlung(geladen);
  assert.equal(neu.zaehlung, undefined);
  assert.equal(neu.gruppen[0].formeln[0].alt, undefined);
});

test("Formel-Suche wie im Glossar: Name vor Gruppe vor Text", async () => {
  const { sucheFormeln } = await import("../src/lib/formeln.ts");
  const alle = [
    { name: "Bruttoinlandsprodukt", gruppe: "VGR", text: "Summe der Wertschöpfung" },
    { name: "Preiselastizität", gruppe: "Elastizitäten", text: "Mittelpunktmethode" },
    { name: "Kreuzpreiselastizität", gruppe: "Elastizitäten", text: "" },
    { name: "Wertschöpfung", gruppe: "VGR", text: "" },
  ];
  assert.deepEqual(sucheFormeln(alle, "preis").map((x) => x.name), ["Preiselastizität", "Kreuzpreiselastizität"]);
  assert.deepEqual(sucheFormeln(alle, "wertsch").map((x) => x.name), ["Wertschöpfung", "Bruttoinlandsprodukt"]);
  assert.deepEqual(sucheFormeln(alle, "elastizitäten").map((x) => x.name), ["Preiselastizität", "Kreuzpreiselastizität"]);
  assert.equal(sucheFormeln(alle, "  ").length, 4);
});
