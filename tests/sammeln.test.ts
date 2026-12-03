import { test } from "node:test";
import assert from "node:assert/strict";
import { RAD, SAMMEL_FAECHER, SAMMEL_ITEMS, album, comboBonus, comboMulti, comboSerie, fundZiehen, radZiehen, sammelFachVon } from "../src/lib/sammeln.ts";
import { wochenRueckblick } from "../src/lib/rueckblick.ts";
import { endspurtFach, aktiveEvents } from "../src/lib/events.ts";
import { ARTIKEL, kaufbar, konto } from "../src/lib/shop.ts";
import { GEHEIME, meilensteinSkins, naechsterMeilenstein } from "../src/lib/geheim.ts";
import { freischaltungen } from "../src/lib/spiel.ts";

test("Combo: ab 10 ×1,5, ab 20 ×2, endet bei Fehler", () => {
  assert.equal(comboSerie(["richtig", "richtig", "falsch", "richtig"]), 2);
  assert.equal(comboMulti(9), 1);
  assert.equal(comboBonus(10), 5);
  assert.equal(comboBonus(20), 10);
});

test("Sammel-Items: 8 je Fach, Fach aus Kursnamen, Seltenheit nach Zufall", () => {
  for (const f of SAMMEL_FAECHER) assert.equal(SAMMEL_ITEMS.filter((x) => x.fach === f.key).length, 8);
  assert.equal(new Set(SAMMEL_ITEMS.map((x) => x.id)).size, SAMMEL_ITEMS.length);
  assert.equal(sammelFachVon("Grundlagen der Volkswirtschaftslehre")?.key, "vwl");
  assert.equal(sammelFachVon("Einführung in die Bildungspsychologie")?.key, "psy");
  assert.equal(sammelFachVon("Quantitative Methoden")?.key, "qm");
  assert.equal(sammelFachVon("Grundlagen der Wirtschaftspädagogik")?.key, "wip");
  assert.equal(fundZiehen("vwl", 0, 0)?.seltenheit, "gewoehnlich");
  assert.equal(fundZiehen("vwl", 0.99, 0)?.seltenheit, "legendaer");
  assert.equal(fundZiehen("xyz", 0.5, 0.5), null);
  const a = album([{ user_id: "t", art: "sammel", inhalt: { id: "vwl-keynes" } }, { user_id: "t", art: "sammel", inhalt: { id: "vwl-keynes" } }], "t");
  assert.equal(a.get("vwl-keynes"), 2);
});

test("Glücksrad: Gewichte ergeben 100, Ziehung trifft jedes Feld", () => {
  assert.equal(RAD.reduce((s, f) => s + f.gewicht, 0), 100);
  assert.equal(radZiehen(0), 0);
  assert.equal(radZiehen(0.9999), RAD.length - 1);
  for (const f of RAD.filter((x) => x.artikel)) assert.ok(ARTIKEL.some((a) => a.id === f.artikel));
});

test("Exklusive, Meilenstein- und Event-Sachen: nicht normal kaufbar", () => {
  const ex = ARTIKEL.filter((a) => a.exklusiv);
  assert.ok(ex.length >= 4 && ex.every((a) => !kaufbar(a, "2026-12-10")));
  const advent = ARTIKEL.find((a) => a.id === "titel-elf")!;
  assert.ok(kaufbar(advent, "2026-12-10"));
  assert.ok(!kaufbar(advent, "2027-01-02"));
  assert.equal(meilensteinSkins(5).length, 1);
  assert.equal(naechsterMeilenstein(5)?.level, 10);
  const f = freischaltungen({ level: 10, abzeichen: [], pokale: 0 });
  assert.ok(f.rahmen.find((x) => x.id === "rahmen-aufsteiger")!.frei);
  assert.ok(!f.animationen.find((x) => x.id === "ani-aura")!.frei);
  assert.equal(konto(0, [], [], "t", 40).frei, 140);
});

test("Events: Endspurt = Fach der nächsten Klausur", () => {
  const k = [
    { id: "vwl", tag: "2026-12-12" },
    { id: "qm", tag: "2026-12-18" },
  ];
  assert.equal(endspurtFach("2026-12-05", k), "vwl");
  assert.equal(endspurtFach("2026-12-13", k), "qm");
  assert.equal(endspurtFach("2026-11-20", k), null);
  assert.ok(aktiveEvents("2026-12-10").length >= 2);
});

test("Geheime Abzeichen: eindeutig", () => {
  assert.equal(new Set(GEHEIME.map((g) => g.id)).size, GEHEIME.length);
});

test("Wochen-Rückblick: Folien mit Zahlen", () => {
  const tage = Array.from({ length: 7 }, (_, i) => `2026-11-${String(30 + i).padStart(2, "0")}`.replace("2026-11-31", "2026-12-01").replace("2026-11-32", "2026-12-02").replace("2026-11-33", "2026-12-03").replace("2026-11-34", "2026-12-04").replace("2026-11-35", "2026-12-05").replace("2026-11-36", "2026-12-06"));
  const r = wochenRueckblick({
    name: "Tom",
    montag: tage[0],
    tage,
    antworten: [
      { tag: tage[1], fach: "VWL", richtig: 20, teilweise: 5, falsch: 5 },
      { tag: tage[2], fach: "QM", richtig: 5, teilweise: 0, falsch: 5 },
    ],
    sekunden: new Map([[tage[1], 3600]]),
    xpProTag: new Map([[tage[1], 245], [tage[2], 60]]),
    xpVorwoche: 100,
    comboRekord: 12,
    funde: [{ emoji: "🎓", name: "Keynes", seltenheit: "episch" }],
    duelle: { gespielt: 2, gewonnen: 1 },
    quizTage: 3,
    andere: [{ name: "Fynn", xp: 200 }],
  });
  assert.equal(r.fragen, 40);
  assert.equal(r.xp, 305);
  assert.ok(r.folien.some((f) => f.gross === "VWL"));
  assert.ok(r.folien.some((f) => f.gross === "Platz 1!"));
  assert.ok(r.folien.some((f) => f.gross === "Keynes"));
});
