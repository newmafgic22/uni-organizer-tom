import { test } from "node:test";
import assert from "node:assert/strict";
import { COTUTOR_KLAUSUREN } from "../src/lib/bp/cotutorKlausuren.ts";
import { festeKarten, festesFach, festeKlausur, festNachThema } from "../src/lib/festeKlausuren.ts";

test("CoTutor-Klausuren: 5 Stück (Nr. 6–10), BP-Format, jede CoTutor-Frage genau einmal, nach Themen sortiert", () => {
  assert.deepEqual(COTUTOR_KLAUSUREN.map((k) => k.nr), [6, 7, 8, 9, 10]);
  const fragen = new Set<string>();
  for (const k of COTUTOR_KLAUSUREN) {
    assert.ok(k.aufgaben.length >= 28 && k.aufgaben.length <= 34, `${k.titel}: ${k.aufgaben.length}`);
    const bloecke: string[] = [];
    for (const a of k.aufgaben) {
      assert.ok(!fragen.has(a.f + a.o!.join("|")), "doppelt: " + a.f);
      fragen.add(a.f + a.o!.join("|"));
      assert.ok(a.o && a.o.length >= 2 && a.o.length <= 5, a.f);
      assert.equal(new Set(a.o).size, a.o.length, a.f);
      const r = a.r as number[];
      assert.ok(Array.isArray(r) && r.length >= 1 && r.length <= 3, a.f);
      assert.ok(r.length < a.o.length || a.o.length === 1, `${a.f}: alle Antworten richtig`);
      assert.ok(r.every((i) => i >= 0 && i < a.o!.length), a.f);
      assert.ok(a.e.startsWith("Richtig"), a.f);
      assert.ok(a.t.includes(" · "), a.t);
      const block = a.t;
      if (bloecke[bloecke.length - 1] !== block) {
        assert.ok(!bloecke.includes(block), `${k.titel}: Thema ${block} nicht am Stück`);
        bloecke.push(block);
      }
    }
    // jede Klausur deckt (fast) alle CoTutor-Kapitel ab
    assert.ok(bloecke.length >= 11, `${k.titel}: nur ${bloecke.length} Kapitel`);
  }
  assert.ok(fragen.size >= 150, `nur ${fragen.size} Fragen`);
});

test("CoTutor-Klausuren hängen an Bildungspsychologie: Probeklausur, Simulation und Verlauf finden sie", () => {
  const bp = festesFach("BW 1: Einführung in die Bildungspsychologie [V] [1. PG] (HWS 2026)")!;
  assert.equal(bp.klausuren.length, 10);
  assert.equal(festeKlausur(bp, 8).titel, "CoTutor-Klausur 3");
  const karten = festeKarten(bp, 6, "kurs");
  assert.equal(karten.length, COTUTOR_KLAUSUREN[0].aufgaben.length);
  assert.ok(karten.every((k) => "kreuze" in k && k.kreuze && k.punkte! >= 1));
  assert.equal(festNachThema("bp:10")?.klausur.titel, "CoTutor-Klausur 5");
});
