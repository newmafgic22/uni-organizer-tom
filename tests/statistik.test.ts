import { test } from "node:test";
import assert from "node:assert/strict";
import { heatmap, tagStunde, besteZeit } from "../src/lib/statistik.ts";

test("Wochentag und Stunde in deutscher Zeit", () => {
  assert.deepEqual(tagStunde("2026-12-03T20:30:00Z"), [3, 21]); // Do 21 Uhr
  assert.deepEqual(tagStunde("2026-12-06T23:30:00Z"), [0, 0]); // Mo 0:30
});

test("Heatmap und beste Zeit", () => {
  const a = [
    ...Array.from({ length: 30 }, () => ({ created_at: "2026-12-03T09:00:00Z", bewertung: "richtig" })),
    ...Array.from({ length: 30 }, () => ({ created_at: "2026-12-03T20:00:00Z", bewertung: "falsch" })),
  ];
  const h = heatmap(a);
  assert.equal(h.zellen[3][10].n, 30);
  assert.equal(h.maxN, 30);
  const b = besteZeit(h.proStunde);
  assert.ok(b && b.quote === 1 && b.von <= 10 && b.von >= 8);
});
