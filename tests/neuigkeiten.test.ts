import { test } from "node:test";
import assert from "node:assert/strict";
import { NEUIGKEITEN, ungesehen, fmtDatum, type Neuigkeit } from "../src/lib/neuigkeiten.ts";

const l: Neuigkeit[] = [
  { id: "2026-12-05a", datum: "2026-12-05", titel: "c", punkte: [] },
  { id: "2026-12-01b", datum: "2026-12-01", titel: "b", punkte: [] },
  { id: "2026-12-01a", datum: "2026-12-01", titel: "a", punkte: [] },
];

test("ungesehen: nur neuere Einträge", () => {
  assert.deepEqual(ungesehen("2026-12-01a", l).map((n) => n.titel), ["c", "b"]);
  assert.deepEqual(ungesehen("2026-12-05a", l), []);
  assert.equal(ungesehen(null, l).length, 3);
});

test("Liste: neueste zuerst, ids eindeutig, Punkte vorhanden", () => {
  const ids = NEUIGKEITEN.map((n) => n.id);
  assert.deepEqual([...ids].sort().reverse(), ids);
  assert.equal(new Set(ids).size, ids.length);
  for (const n of NEUIGKEITEN) {
    assert.match(n.id, /^\d{4}-\d{2}-\d{2}[a-z]$/);
    assert.ok(n.id.startsWith(n.datum));
    assert.ok(n.punkte.length >= 1 && n.punkte.length <= 6);
  }
});

test("fmtDatum", () => assert.equal(fmtDatum("2026-12-01"), "1. Dezember 2026"));
