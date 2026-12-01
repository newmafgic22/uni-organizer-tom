import { test } from "node:test";
import assert from "node:assert/strict";
import { faecherBauen, lesereihenfolge, nachbarn, pruefeGliederung, stationLink } from "../src/lib/gliederung.ts";

const kurse = [
  { id: "k1", name: "GVWL [V] (HWS 2026)", gliederung: null as unknown },
  { id: "k2", name: "GVWL [Ü] (HWS 2026)", gliederung: null as unknown },
  { id: "k3", name: "Analysis", gliederung: null as unknown },
];
const themen = [
  { id: "a", titel: "VL 01 – Einführung", course_id: "k1" },
  { id: "b", titel: "VL 02 – Handel", course_id: "k1" },
  { id: "c", titel: "VL 03 – Markt", course_id: "k1" },
  { id: "d", titel: "Übung 01 – Handel", course_id: "k2" },
  { id: "x", titel: "Foliensatz 0 – Aussagenlogik", course_id: "k3" },
];

test("pruefeGliederung: höchstens 5 Kapitel, unbekannte und doppelte Themen fliegen raus", () => {
  const g = pruefeGliederung(
    { kapitel: [...Array(7)].map((_, i) => ({ titel: `K${i}`, themen: ["a", "a", "zzz", `t${i}`] })) },
    new Set(["a", "t1", "t2", "t3", "t4", "t5", "t6"]),
  )!;
  assert.equal(g.kapitel.length, 5);
  assert.deepEqual(g.kapitel[0].themen, ["a"]);
  assert.deepEqual(g.kapitel[1].themen, ["t1"]);
  assert.equal(pruefeGliederung({ kapitel: "nein" }), null);
  assert.equal(pruefeGliederung(null), null);
});

test("faecherBauen: Kurse mit gleichem Anzeigenamen sind ein Fach, Gliederung + Rest", () => {
  const ohne = faecherBauen(kurse, themen);
  const vwl = ohne.find((f) => f.kursIds.includes("k2"))!;
  assert.deepEqual(vwl.kursIds.sort(), ["k1", "k2"]);
  assert.equal(vwl.id, "k1");
  assert.equal(vwl.hatGliederung, false);
  assert.equal(vwl.rest.length, 4);

  const mit = faecherBauen(
    [{ ...kurse[0], gliederung: { einleitung: "E", kapitel: [{ titel: "Grundlagen", kurz: "k", themen: ["a", "b", "d"] }, { titel: "Markt", themen: ["c"] }] } }, kurse[1], kurse[2]],
    themen,
  );
  const f = mit.find((x) => x.id === "k1")!;
  assert.equal(f.hatGliederung, true);
  assert.equal(f.kapitel.length, 2);
  assert.deepEqual(f.kapitel[0].liste.map((t) => t.id), ["a", "b", "d"]);
  assert.equal(f.rest.length, 0);
  const r = lesereihenfolge(f);
  assert.deepEqual(r.map((s) => stationLink(f, s)), ["/lernen/fach/k1", "/lernen/fach/k1/1", "/lernen/a", "/lernen/b", "/lernen/d", "/lernen/fach/k1/2", "/lernen/c"]);
  const n = nachbarn(f, (s) => s.art === "thema" && s.id === "d");
  assert.equal(stationLink(f, n.weiter!), "/lernen/fach/k1/2");
  assert.equal(stationLink(f, n.zurueck!), "/lernen/b");
});
