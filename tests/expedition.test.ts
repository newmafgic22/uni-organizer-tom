import { test } from "node:test";
import assert from "node:assert/strict";
import { EXPEDITION, expeditionStand, steilhangFach, wegPosition } from "../src/lib/expedition.ts";
import { ARTIKEL, kaufbar } from "../src/lib/shop.ts";

const faecher = [
  { id: "vwl", name: "VWL", fragen: 100, klausur: "2026-12-12" },
  { id: "ana", name: "Analysis", fragen: 100, klausur: "2026-12-17" },
  { id: "alt", name: "Alt", fragen: 50, klausur: "2026-11-01" },
];
const z = (user_id: string, tag: string, course_id: string, richtig: number) => ({ user_id, tag, course_id, richtig });

test("Steilhang: am wenigsten geübtes Fach mit kommender Klausur, nur Tage davor zählen", () => {
  const zeilen = [z("t", "2026-12-01", "vwl", 40), z("f", "2026-12-02", "ana", 10), z("t", "2026-12-04", "ana", 90)];
  assert.equal(steilhangFach("2026-12-04", zeilen, faecher), "ana");
  assert.equal(steilhangFach("2026-12-05", zeilen, faecher), "vwl");
  assert.equal(steilhangFach("2026-12-13", zeilen, faecher), "ana"); // VWL ist geschrieben
  assert.equal(steilhangFach("2026-12-22", zeilen, faecher), null);
});

test("Schritte: richtige Antworten im Zeitraum, Steilhang doppelt, je Person", () => {
  const zeilen = [z("t", "2026-12-02", "vwl", 500), z("t", "2026-12-03", "ana", 30), z("f", "2026-12-03", "vwl", 20), z("f", "2026-12-22", "vwl", 99), z("x", "2026-12-03", "vwl", 99)];
  const s = expeditionStand("2026-12-03", ["t", "f"], zeilen, faecher);
  assert.equal(s.steilhang, "ana");
  assert.equal(s.proPerson.get("t"), 60);
  assert.equal(s.proPerson.get("f"), 20);
  assert.equal(s.schritte, 80);
  assert.equal(s.heute.get("t"), 60);
  assert.equal(s.erreicht, 0);
  assert.equal(s.bisNaechste, EXPEDITION.etappen[0].bei - 80);
  assert.equal(s.tageRest, 18);
  assert.ok(s.aktiv);
});

test("Etappen: aufsteigend, Belohnungen vorhanden und nicht kaufbar", () => {
  const e = EXPEDITION.etappen;
  assert.ok(e.every((x, i) => i === 0 || x.bei > e[i - 1].bei));
  for (const x of e) {
    if (x.artikel) {
      const a = ARTIKEL.find((y) => y.id === x.artikel);
      assert.ok(a && a.expedition === x.nr && !kaufbar(a, "2026-12-05"));
    } else assert.ok((x.muenzen ?? 0) > 0);
  }
  const voll = expeditionStand("2026-12-10", ["t"], [z("t", "2026-12-05", "vwl", 5000)], faecher);
  assert.equal(voll.erreicht, 5);
  assert.equal(voll.bisNaechste, 0);
});

test("Weg: linear zwischen den Etappen", () => {
  const idx = [2, 6, 10, 14, 16];
  assert.equal(wegPosition(0, idx), 0);
  assert.equal(wegPosition(100, idx), 1);
  assert.equal(wegPosition(200, idx), 2);
  assert.equal(wegPosition(350, idx), 4);
  assert.equal(wegPosition(99999, idx), 16);
});
