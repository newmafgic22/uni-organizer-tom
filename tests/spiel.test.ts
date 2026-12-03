import { test } from "node:test";
import assert from "node:assert/strict";
import {
  KEINE_WERTE,
  bossStand,
  challengeAuswahl,
  freischaltungen,
  levelVon,
  profilBereinigen,
  quizKaestchen,
  quizPunkte,
  quizSerie,
  stufenAbzeichen,
  tagesFragen,
  wochenChallenges,
  wochenWerte,
  xpFuerLevel,
} from "../src/lib/spiel.ts";

test("Level: 0, 100, 300, 600 … XP", () => {
  assert.equal(xpFuerLevel(1), 0);
  assert.equal(xpFuerLevel(2), 100);
  assert.equal(xpFuerLevel(4), 600);
  assert.equal(levelVon(0).level, 1);
  assert.equal(levelVon(99).level, 1);
  assert.equal(levelVon(100).level, 2);
  const l = levelVon(450);
  assert.equal(l.level, 3);
  assert.equal(l.prozent, 50);
  assert.equal(l.titel, "Hörsaal-Hopper");
  assert.equal(levelVon(xpFuerLevel(10)).titel, "Klausur-Taktiker");
});

test("Abzeichen-Stufen: Nachteule 50/100/350/500/1000", () => {
  const a = (nacht: number) => stufenAbzeichen({ ...KEINE_WERTE, nacht }).find((x) => x.id === "nacht")!;
  assert.equal(a(49).stufe, 0);
  assert.equal(a(50).stufe, 1);
  assert.equal(a(100).stufe, 2);
  assert.equal(a(350).stufe, 3);
  assert.equal(a(500).stufe, 4);
  assert.equal(a(1000).stufe, 5);
  assert.equal(a(1000).naechstes, null);
  assert.equal(a(225).prozent, 50); // halb zwischen 100 und 350
});

const tag = (t: string, n: number, kurs = "vwl") => ({ tag: t, course_id: kurs, richtig: n, teilweise: 0, falsch: 0 });

test("Wochenwerte", () => {
  const w = wochenWerte("2026-11-30", [tag("2026-11-30", 25), tag("2026-12-01", 25, "qm"), tag("2026-12-07", 99)], [{ tag: "2026-12-01", sekunden: 3600 }], ["2026-12-02"], ["2026-12-01", "2026-12-01"]);
  assert.equal(w.fragen, 50);
  assert.equal(w.tage20, 2);
  assert.equal(w.faecher20, 2);
  assert.equal(w.duelle, 1);
  assert.equal(w.quizTage, 1);
  assert.equal(w.lernzeitMin, 60);
  assert.equal(w.quote, 100);
});

test("Challenges: gleich für alle, Fokus-Fach vor der Klausur, Ziel wächst mit", () => {
  const fokus = { kursId: "vwl", name: "VWL", datum: "2026-12-12" };
  const a = challengeAuswahl("2026-11-30", fokus);
  const b = challengeAuswahl("2026-11-30", fokus);
  assert.deepEqual(a.einzeln.map((x) => x.id), b.einzeln.map((x) => x.id));
  assert.equal(a.einzeln[0].id, "fokus");
  assert.equal(a.einzeln.length, 3);
  const tage = [tag("2026-11-30", 120), tag("2026-11-23", 400), tag("2026-11-16", 400), tag("2026-11-09", 400)];
  const werte = (_p: string, mo: string) => wochenWerte(mo, tage, [], [], []);
  const c = wochenChallenges("2026-11-30", ["tom"], werte, [fokus]);
  const f = c.proPerson.get("tom")!.find((x) => x.id === "fokus")!;
  assert.equal(f.ziel, 450); // 400 × 1,15 = 460 → auf 25 gerundet
  assert.equal(f.wert, 120);
  assert.equal(f.geschafft, false);
  assert.equal(c.team.geschafft, false); // allein gibt es keine Team-Challenge
});

test("Tages-Quiz: Punkte, Kästchen, gleiche Fragen, Serie", () => {
  const alle = [{ b: "richtig" as const, ms: 1 }, { b: "richtig" as const, ms: 1 }, { b: "richtig" as const, ms: 1 }];
  assert.equal(quizPunkte(alle), 80);
  assert.equal(quizPunkte([{ b: "richtig", ms: 1 }, { b: "teilweise", ms: 1 }, { b: "falsch", ms: 1 }]), 30);
  assert.equal(quizKaestchen([{ b: "richtig", ms: 1 }, { b: "teilweise", ms: 1 }, { b: "falsch", ms: 1 }]), "🟩🟨🟥");
  const k = Array.from({ length: 30 }, (_, i) => ({ t: `th${i % 5}`, n: i }));
  const x = tagesFragen(k, "2026-12-03");
  assert.deepEqual(x, tagesFragen([...k].reverse(), "2026-12-03"));
  assert.equal(new Set(x.map((f) => f.t)).size, 3);
  assert.notDeepEqual(x, tagesFragen(k, "2026-12-04"));
  assert.equal(quizSerie(new Set(["2026-12-01", "2026-12-02"]), "2026-12-03"), 2);
  assert.equal(quizSerie(new Set(["2026-12-01", "2026-12-02", "2026-12-03"]), "2026-12-03"), 3);
});

test("Boss: Herzen bei 15/30/45/60/75 %, besiegt bei 75 %", () => {
  const b = bossStand(100, ["tom", "fynn"], new Map([["tom", 40], ["fynn", 20]]), new Map(), 5);
  assert.equal(b.prozent, 30);
  assert.equal(b.herzenWeg, 2);
  assert.equal(b.noetig, 150);
  assert.equal(b.hp, 90);
  assert.equal(b.proTag, 18);
  assert.equal(b.besiegt, false);
  const s = bossStand(100, ["tom", "fynn"], new Map([["tom", 80], ["fynn", 70]]), new Map(), 1);
  assert.equal(s.besiegt, true);
  assert.equal(s.hp, 0);
});

test("Profil: nur Freigeschaltetes bleibt", () => {
  const e = { level: 3, abzeichen: stufenAbzeichen({ ...KEINE_WERTE, nacht: 60 }), pokale: 0 };
  const f = freischaltungen(e);
  assert.ok(f.emojis.find((x) => x.wert === "🦊")!.frei);
  assert.ok(!f.emojis.find((x) => x.wert === "🐼")!.frei);
  assert.ok(f.titel.some((x) => x.wert === "🦉 Nachteule I"));
  assert.deepEqual(profilBereinigen({ emoji: "🦉", rahmen: "gold", farbe: "#ec4899", titel: "🐣 Ersti" }, e), { emoji: "🦉", rahmen: null, farbe: "#ec4899", titel: "🐣 Ersti", hintergrund: null, animation: null, namensfarbe: null, theme: null });
});

test("Boss-Namen passen zu den Kurznamen", async () => {
  const { bossFuer } = await import("../src/lib/spiel.ts");
  for (const f of ["VWL", "Psychologie", "Analysis", "QM", "WiPäd"]) assert.notEqual(bossFuer(f).name, "Der Klausur-Boss", f);
});
