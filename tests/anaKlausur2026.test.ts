import { test } from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { ANA_2026_NR, ANA_KLAUSUR_2026, ANA_KLAUSUR_2026_FEST } from "../src/lib/ana/klausur2026.ts";
import { echteKlausurenFuer } from "../src/lib/echteKlausuren.ts";
import { festeKarten, festesFach, festNachThema } from "../src/lib/festeKlausuren.ts";

const KURS = "Analysis [V] (HWS 2026)";

test("echte Analysis-Klausur 17.12.2026: 25 Aufgaben, Lösungen wie im offiziellen Lösungsblatt (Version B)", () => {
  assert.equal(ANA_KLAUSUR_2026.length, 25);
  assert.equal(ANA_KLAUSUR_2026.map((x) => "ABCD"[x.r as number]).join(""), "ADBBDCBCBDCDDCCAABCCBBBAA");
  for (const x of ANA_KLAUSUR_2026) {
    assert.equal(new Set(x.o).size, 4, x.f);
    assert.ok(x.t.includes(" · ") && x.e.length > 20, x.f);
  }
});

test("alle Formeln lassen sich setzen", () => {
  for (const x of ANA_KLAUSUR_2026)
    for (const text of [x.f, x.e, ...x.o!]) {
      const teile = text.split("$");
      assert.equal(teile.length % 2, 1, text);
      teile.forEach((formel, i) => {
        if (i % 2) katex.renderToString(formel, { throwOnError: true, strict: "error" });
      });
    }
});

test("Rechenaufgaben nachgerechnet", () => {
  const nah = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-4, `${a} ≠ ${b}`);
  const fehler = Math.abs(Math.exp(0.5) - 1.5); // 4
  assert.ok(fehler > 0.1 && fehler < 1);
  const l = 25 / 7; // 6: x = 7λ, y = 4λ
  nah(4 * 7 * l + 7 * 4 * l, 200);
  const h = 1e-6, a = 1.7;
  nah((Math.log(a + h) - Math.log(a)) / h, 1 / a); // 7
  nah(((a + h) ** 2 - a ** 2) / h, 2 * a); // 10
  const t = 1.3, g = (s: number) => s ** 2 + (2 * s) ** 2; // 8
  nah((g(t + h) - g(t - h)) / (2 * h), 2 * t + 4 * (2 * t));
  assert.deepEqual([2, 2 * 3 - 1, 2 * (3 * 2 - 1) + (-1 * 2 - 0)], [2, 5, 8]); // 13
  nah(-(3 * 9 - 6 * 3) / (3 * 9 - 6 * 3), -1); // 14
  for (const A of [true, false]) for (const B of [true, false]) assert.equal((A && B) || (!A && !B), A === B); // 15
  nah(Math.hypot(3, 3), Math.sqrt(18)); // 16
  nah(7 * 2 - (10 * 5) / 6, (2 * 5) / 6 + 2 * 2); // 19
});

test("steht als Klausur Nr. 6 bei Analysis und im Abgleich Vorbereitung vs. Klausur", () => {
  const fach = festesFach(KURS)!;
  assert.deepEqual(fach.klausuren.map((k) => k.nr), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(festNachThema(`ana:${ANA_2026_NR}`)?.klausur, ANA_KLAUSUR_2026_FEST);
  const karten = festeKarten(fach, ANA_2026_NR, "kurs");
  assert.ok(karten.length === 25 && karten.every((k) => k.festKlausur === "ana:6"));
  const [echt] = echteKlausurenFuer(KURS);
  assert.equal(echt.festNr, ANA_2026_NR);
  // dieselbe Klausur im Material (Version A/B) zählt nicht als Vorbereitung, ältere schon
  assert.ok(echt.imMaterial!.test("Altklausur 2026"));
  assert.ok(echt.imMaterial!.test("Altklausur 2026 (Version A)"));
  assert.ok(!echt.imMaterial!.test("Altklausur HWS 2025 T2 (03.02.2026)"));
  assert.equal(echt.aufgaben.length, 25);
  assert.equal(new Set(echt.aufgaben.map((x) => x.id)).size, 25);
});
