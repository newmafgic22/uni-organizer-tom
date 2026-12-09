import { test } from "node:test";
import assert from "node:assert/strict";
import katex from "katex";
import { QM_PROBEKLAUSUREN } from "../src/lib/qmProbeklausuren.ts";
import { festeKarten, festesFach } from "../src/lib/festeKlausuren.ts";

test("5 Probeklausuren QM: 5 Aufgaben mit je 9 Punkten, zusammen 45 Punkte", () => {
  assert.equal(QM_PROBEKLAUSUREN.length, 5);
  for (const k of QM_PROBEKLAUSUREN) {
    const jeAufgabe = new Map<string, number>();
    for (const x of k.aufgaben) {
      assert.ok(x.p && x.p >= 1 && x.p <= 7, x.f);
      assert.ok(x.f.length > 20 && x.e.length > 20, x.f);
      jeAufgabe.set(x.t, (jeAufgabe.get(x.t) ?? 0) + x.p);
      if (x.o) {
        assert.ok(x.o.length >= 2 && x.o.length <= 5 && new Set(x.o).size === x.o.length, x.f);
        assert.ok(typeof x.r === "number" && x.r >= 0 && x.r < x.o.length, x.f);
      }
      // ohne Taschenrechner: Ergebnisse haben höchstens 2 Nachkommastellen
      if (x.z !== undefined) assert.ok(Math.abs(x.z * 100 - Math.round(x.z * 100)) < 1e-9, x.f);
    }
    assert.deepEqual([...jeAufgabe.keys()].map((t) => t.slice(0, 9)), ["Aufgabe 1", "Aufgabe 2", "Aufgabe 3", "Aufgabe 4", "Aufgabe 5"], k.titel);
    assert.deepEqual([...jeAufgabe.values()], [9, 9, 9, 9, 9], k.titel);
    // höchstens 10 Punkte müssen selbst bewertet werden
    const offen = k.aufgaben.filter((x) => !x.o && x.z === undefined).reduce((s, x) => s + (x.p ?? 0), 0);
    assert.ok(offen <= 10, k.titel);
  }
});

test("QM: alle Formeln lassen sich setzen", () => {
  for (const k of QM_PROBEKLAUSUREN)
    for (const x of k.aufgaben)
      for (const text of [x.f, x.e, ...(x.o ?? [])]) {
        const teile = text.split("$");
        assert.equal(teile.length % 2, 1, text);
        teile.forEach((formel, i) => {
          if (i % 2) katex.renderToString(formel, { throwOnError: true, strict: "error" });
        });
      }
});

test("QM ist als festes Fach angelegt, Karten tragen die Punkte", () => {
  const fach = festesFach("Quantitative Methoden [V] (HWS 2026)")!;
  assert.equal(fach.kuerzel, "qm");
  assert.equal(fach.minuten, 45);
  const karten = festeKarten(fach, 3, "kurs") as { punkte?: number }[];
  assert.equal(karten.reduce((s, k) => s + (k.punkte ?? 0), 0), 45);
});
