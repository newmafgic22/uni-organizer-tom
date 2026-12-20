import { test } from "node:test";
import assert from "node:assert/strict";
import { WIP_PROBEKLAUSUREN } from "../src/lib/wipProbeklausuren.ts";
import { FEST_THEMA, festeKarten, festesFach, festNachThema } from "../src/lib/festeKlausuren.ts";

test("WiPäd: Übungsklausur HWS 2026 1:1, 7 Aufgaben mit 2/4/4/6/8/2/4 Punkten = 30", () => {
  assert.equal(WIP_PROBEKLAUSUREN.length, 1);
  const k = WIP_PROBEKLAUSUREN[0];
  const jeAufgabe = new Map<string, number>();
  for (const x of k.aufgaben) {
    assert.ok(x.f.length > 20 && x.e.length > 20, x.f);
    if (x.o) {
      assert.ok(new Set(x.o).size === x.o.length, x.f);
      assert.ok(typeof x.r === "number" && x.r >= 0 && x.r < x.o.length, x.f);
    }
    const nr = x.t.slice(0, 9);
    jeAufgabe.set(nr, (jeAufgabe.get(nr) ?? 0) + (x.p ?? 1));
  }
  assert.deepEqual([...jeAufgabe.values()], [2, 4, 4, 6, 8, 2, 4]);
  assert.equal([...jeAufgabe.values()].reduce((s, p) => s + p, 0), 30);
});

test("WiPäd ist festes Fach, aber nur zusätzlich zur zufälligen Probeklausur", () => {
  for (const name of ["Grundlagen der Wirtschaftspädagogik [V] (HWS 2026)", "Grundlagen der Wirtschaftspaedagogik Übung"]) {
    const fach = festesFach(name)!;
    assert.equal(fach.kuerzel, "wip");
    assert.equal(fach.zusaetzlich, true);
    assert.equal(fach.minuten, 30);
  }
  // andere Fächer ersetzen weiter die zufällige Probeklausur
  assert.equal(festesFach("Grundlagen der Volkswirtschaftslehre [V] (HWS 2026)")!.zusaetzlich, undefined);
  const fach = festesFach("Grundlagen der Wirtschaftspädagogik")!;
  const karten = festeKarten(fach, 1, "kurs") as { punkte?: number; festKlausur?: string }[];
  assert.equal(karten.reduce((s, k) => s + (k.punkte ?? 1), 0), 30);
  assert.ok(karten.every((k) => k.festKlausur === "wip:1"));
  assert.ok(FEST_THEMA.test("wip:1"));
  assert.equal(festNachThema("wip:1")?.klausur.titel, "Übungsklausur HWS 2026 (echt)");
});
