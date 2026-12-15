import { test } from "node:test";
import assert from "node:assert/strict";
import { BP_PROBEKLAUSUREN } from "../src/lib/bpProbeklausuren.ts";
import { festeKarten, festesFach, festeKlausur, FEST_THEMA } from "../src/lib/festeKlausuren.ts";
import { kreuzPunkte } from "../src/lib/simulation.ts";

test("5 Probeklausuren Bildungspsychologie: je 30 Fragen, 5 Antworten, 1 bis 3 richtige, nach Themen sortiert", () => {
  assert.equal(BP_PROBEKLAUSUREN.length, 5);
  const alleFragen = new Set<string>();
  for (const k of BP_PROBEKLAUSUREN) {
    assert.equal(k.aufgaben.length, 30, k.titel);
    const bloecke: string[] = [];
    const stellen = new Set<string>();
    for (const x of k.aufgaben) {
      assert.ok(x.f.length > 20 && x.e.length > 40, x.f);
      const schluessel = x.f + [...(x.o ?? [])].sort().join("|");
      assert.ok(!alleFragen.has(schluessel), "doppelte Frage: " + x.f);
      alleFragen.add(schluessel);
      assert.ok(x.o && x.o.length === 5, x.f);
      assert.equal(new Set(x.o).size, 5, x.f);
      assert.ok(Array.isArray(x.r), x.f);
      const r = x.r as number[];
      assert.ok(r.length >= 1 && r.length <= 3, x.f);
      assert.ok(r.every((i) => i >= 0 && i < 5) && new Set(r).size === r.length, x.f);
      stellen.add(r.join(","));
      // Erklärung nennt keine Antwort-Buchstaben (die Reihenfolge ist gemischt)
      assert.ok(!/\b(Antwort|Option) [A-E]\b/.test(x.e), x.f);
      const block = x.t.split(" · ")[0];
      assert.ok(x.t.includes(" · "), x.t);
      if (bloecke[bloecke.length - 1] !== block) {
        assert.ok(!bloecke.includes(block), `${k.titel}: Thema ${block} nicht am Stück`);
        bloecke.push(block);
      }
    }
    assert.ok(bloecke.length >= 8, k.titel);
    assert.ok(stellen.size >= 8, k.titel + ": richtige Antworten zu gleichförmig verteilt");
    const punkte = k.aufgaben.reduce((s, x) => s + (x.r as number[]).length, 0);
    assert.ok(punkte >= 45 && punkte <= 70, `${k.titel}: ${punkte} Punkte`);
  }
});

test("Kreuz-Wertung: 1 Punkt je richtigem Kreuz, mehr Kreuze als richtige = 0, kein Minus", () => {
  const o = [{ richtig: true }, { richtig: false }, { richtig: true }, { richtig: false }, { richtig: false }];
  assert.equal(kreuzPunkte(o, [0, 2]), 2);
  assert.equal(kreuzPunkte(o, [0]), 1);
  assert.equal(kreuzPunkte(o, [0, 1]), 1);
  assert.equal(kreuzPunkte(o, [1, 3]), 0);
  assert.equal(kreuzPunkte(o, [0, 1, 2]), 0);
  assert.equal(kreuzPunkte(o, []), 0);
});

test("Feste Fächer: Zuordnung, Karten und Themen-Kürzel", () => {
  const bp = festesFach("BW 1 Einführung in die Bildungspsychologie")!;
  assert.equal(bp.kuerzel, "bp");
  assert.equal(bp.minuten, 90);
  assert.equal(festesFach("Grundlagen der Volkswirtschaftslehre")!.kuerzel, "gvwl");
  assert.ok(!festesFach("Business English"));
  assert.equal(festeKlausur(bp, 11).nr, 1);
  const karten = festeKarten(bp, 2, "kurs");
  assert.equal(karten.length, 30);
  for (const k of karten as { kreuze?: boolean; punkte?: number; optionen?: { richtig: boolean }[] }[]) {
    assert.equal(k.kreuze, true);
    assert.equal(k.optionen!.length, 5);
    assert.equal(k.punkte, k.optionen!.filter((x) => x.richtig).length);
  }
  assert.ok(FEST_THEMA.test("bp:3") && FEST_THEMA.test("gvwl:5") && !FEST_THEMA.test("bp:x"));
});
