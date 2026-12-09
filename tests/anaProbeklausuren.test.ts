import { test } from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { ANA_PROBEKLAUSUREN } from "../src/lib/anaProbeklausuren.ts";
import { festeKarten, festesFach } from "../src/lib/festeKlausuren.ts";

test("5 Probeklausuren Analysis: je 25 Aufgaben, 4 Antworten, genau eine richtig", () => {
  assert.equal(ANA_PROBEKLAUSUREN.length, 5);
  const alle = new Set<string>();
  for (const k of ANA_PROBEKLAUSUREN) {
    assert.equal(k.aufgaben.length, 25, k.titel);
    for (const x of k.aufgaben) {
      assert.ok(x.f.length > 20 && x.e.length > 20, x.f);
      assert.ok(!alle.has(x.f), "doppelte Frage: " + x.f);
      alle.add(x.f);
      assert.ok(x.o && x.o.length === 4 && new Set(x.o).size === 4, x.f);
      assert.ok(typeof x.r === "number" && x.r >= 0 && x.r <= 3, x.f);
      assert.ok(x.t.includes(" · "), x.t);
    }
    // richtige Antwort steht nicht immer an derselben Stelle
    const stellen = [0, 1, 2, 3].map((i) => k.aufgaben.filter((x) => x.r === i).length);
    assert.ok(stellen.every((n) => n >= 3 && n <= 10), `${k.titel}: ${stellen}`);
    assert.ok(new Set(k.aufgaben.map((x) => x.t.split(" · ")[0])).size >= 5, k.titel);
  }
});

test("Analysis: alle Formeln lassen sich setzen", () => {
  for (const k of ANA_PROBEKLAUSUREN)
    for (const x of k.aufgaben)
      for (const text of [x.f, x.e, ...(x.o ?? [])]) {
        const teile = text.split("$");
        assert.equal(teile.length % 2, 1, text);
        teile.forEach((formel, i) => {
          if (i % 2) katex.renderToString(formel, { throwOnError: true, strict: "error" });
        });
      }
});

test("Analysis ist als festes Fach angelegt", () => {
  const fach = festesFach("Analysis [V] (HWS 2026)")!;
  assert.equal(fach.kuerzel, "ana");
  assert.equal(fach.minuten, 90);
  const karten = festeKarten(fach, 4, "kurs") as { einzeln?: boolean; optionen?: { richtig: boolean }[] }[];
  assert.equal(karten.length, 25);
  assert.ok(karten.every((k) => k.einzeln && k.optionen!.filter((o) => o.richtig).length === 1));
});
