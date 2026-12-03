import { test } from "node:test";
import assert from "node:assert/strict";
import { themaKnoten, fachKnoten, anordnen } from "../src/lib/mindmap.ts";

const z = "# Titel\n## 1. Angebot\ntext\n### Angebotskurve\n## Das Wichtigste in 5 Punkten\n## 2. Nachfrage (Kap. 4)\n";

test("Thema aus Überschriften", () => {
  const k = themaKnoten({ id: "t", titel: "VL 2 Markt", zusammenfassung: z });
  assert.deepEqual(
    k.kinder.map((x) => x.titel),
    ["Angebot", "Nachfrage"],
  );
  assert.equal(k.kinder[0].kinder[0].titel, "Angebotskurve");
});

test("Anordnen und Einklappen", () => {
  const f = fachKnoten({ id: "f", name: "VWL", kapitel: [{ nr: 1, titel: "Mikro", liste: [{ id: "t", titel: "Markt", zusammenfassung: z }] }], rest: [] });
  const a = anordnen(f, new Set());
  assert.equal(a.plaetze.length, 6);
  const b = anordnen(f, new Set(["t"]));
  assert.equal(b.plaetze.length, 3);
  assert.equal(b.plaetze.find((p) => p.k.id === "t")?.versteckt, 3);
});
