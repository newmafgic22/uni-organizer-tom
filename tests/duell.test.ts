import { test } from "node:test";
import assert from "node:assert/strict";
import { darfWeiter, eigenerStand, gewinner, livePhase, mcBewertung, punkteFuer, waehleFragen, type DuellAntwort } from "../src/lib/duell.ts";

const a = (user_id: string, idx: number, punkte = 0, bereit = false): DuellAntwort => ({ duell_id: "d", user_id, idx, gewaehlt: null, ms: 1000, bewertung: null, punkte, bereit });
const d = { von: "tom", gegen: "fynn", status: "laeuft" as const, frage: 0, frage_start: "2026-12-03T20:00:00Z", sekunden: 30 };
const t0 = Date.parse("2026-12-03T20:00:00Z");

test("MC-Bewertung wie in der Abfrage", () => {
  const o = [{ richtig: true }, { richtig: false }, { richtig: true }];
  assert.equal(mcBewertung(o, [0, 2]), "richtig");
  assert.equal(mcBewertung(o, [0]), "teilweise");
  assert.equal(mcBewertung(o, [1]), "falsch");
});

test("Punkte: 100 + Tempo-Bonus nur bei MC", () => {
  assert.equal(punkteFuer("richtig", 0, 30, true), 150);
  assert.equal(punkteFuer("richtig", 15000, 30, true), 125);
  assert.equal(punkteFuer("richtig", null, 30, true), 100);
  assert.equal(punkteFuer("richtig", 0, 30, false), 100);
  assert.equal(punkteFuer("teilweise", 0, 30, true), 50);
  assert.equal(punkteFuer("falsch", 0, 30, true), 0);
  assert.equal(punkteFuer(null, 0, 30, true), 0);
});

test("Live-Phasen", () => {
  assert.equal(livePhase({ ...d, status: "offen" }, [], t0), "lobby");
  assert.equal(livePhase(d, [], t0 - 1000), "countdown");
  assert.equal(livePhase(d, [], t0 + 5000), "frage");
  assert.equal(livePhase(d, [a("tom", 0)], t0 + 5000), "frage");
  assert.equal(livePhase(d, [a("tom", 0), a("fynn", 0)], t0 + 5000), "aufloesung");
  assert.equal(livePhase(d, [], t0 + 31000), "aufloesung");
  assert.equal(livePhase({ ...d, status: "fertig" }, [], t0), "ende");
});

test("Weiter erst, wenn beide bereit sind oder lange gewartet wurde", () => {
  assert.equal(darfWeiter(d, [a("tom", 0, 0, true)], t0 + 35000), false);
  assert.equal(darfWeiter(d, [a("tom", 0, 0, true), a("fynn", 0, 0, true)], t0 + 10000), true);
  assert.equal(darfWeiter(d, [a("tom", 0, 0, true)], t0 + 61000), true);
});

test("Herausforderung: eigener Stand und Gewinner", () => {
  const l = [a("tom", 0, 100, true), a("tom", 1, 50, true), a("fynn", 0, 200, true), a("tom", 2, 0, false)];
  assert.equal(eigenerStand(l, "tom", 3), 2);
  assert.equal(eigenerStand(l, "fynn", 3), 1);
  assert.equal(gewinner(d, l), "fynn");
  assert.equal(gewinner(d, [a("tom", 0, 50), a("fynn", 0, 50)]), null);
});

test("Fragenauswahl: gemeinsame Lücken zuerst, ohne Doppelte", () => {
  const k = Array.from({ length: 10 }, (_, n) => ({ t: "x", n }));
  const sitzt = (f: { n: number }) => f.n < 7; // nur 7, 8, 9 sind Lücken
  const w = waehleFragen(k, 5, "luecken", sitzt);
  assert.equal(w.length, 5);
  assert.equal(new Set(w.map((f) => f.n)).size, 5);
  for (const n of [7, 8, 9]) assert.ok(w.some((f) => f.n === n));
  assert.equal(waehleFragen(k, 20, "zufall", sitzt).length, 10);
});
