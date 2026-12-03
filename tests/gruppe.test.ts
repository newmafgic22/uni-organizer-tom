import { test } from "node:test";
import assert from "node:assert/strict";
import { anzeigeName, lernSerie, rangliste, sitztProKurs, staerkenVon, zuletztText } from "../src/lib/gruppe.ts";

const tom = { id: "tom", name: "Tom", ich: true, besitzer: true, zuletzt: null };
const fynn = { id: "fynn", name: "Fynn", ich: false, besitzer: false, zuletzt: null };
const z = (user_id: string, tag: string, richtig: number, teilweise = 0, falsch = 0) => ({ user_id, tag, course_id: "vwl", richtig, teilweise, falsch });

test("Namen", () => {
  assert.equal(anzeigeName({ vorname: "Fynn", email: "x@y.de", besitzer: false }), "Fynn");
  assert.equal(anzeigeName({ vorname: null, email: "t.k@web.de", besitzer: true }), "Tom");
  assert.equal(anzeigeName({ vorname: null, email: "max.muster@uni.de", besitzer: false }), "Max");
});

test("Serie: Tage in Folge mit mind. 10 Fragen", () => {
  const m = new Map([["2026-12-01", 12], ["2026-12-02", 10], ["2026-12-03", 3]]);
  assert.equal(lernSerie(m, "2026-12-03"), 2); // heute noch nicht erreicht → bis gestern
  m.set("2026-12-03", 15);
  assert.equal(lernSerie(m, "2026-12-03"), 3);
});

test("Rangliste: XP, Woche, Quote, Abzeichen", () => {
  const tage = [z("tom", "2026-11-30", 10, 2, 3), z("tom", "2026-11-20", 100), z("fynn", "2026-12-01", 5)];
  const [t, f] = rangliste([tom, fynn], tage, [{ user_id: "tom", tag: "2026-12-01", course_id: "vwl", sekunden: 600 }], new Map([["fynn", 1]]), "2026-12-03", "2026-11-30");
  assert.equal(t.xpWoche, 10 * 10 + 2 * 5 + 3 * 2);
  assert.equal(t.xpGesamt, t.xpWoche + 1000);
  assert.equal(t.fragenWoche, 15);
  assert.equal(t.quoteWoche, 73); // (10 + 1) / 15
  assert.equal(t.lernzeitWoche, 600);
  assert.deepEqual(t.woche, [116, 0, 0, 0, 0, 0, 0]);
  assert.equal(t.abzeichen.find((a) => a.id === "marathon")!.stufe, 2); // 100 Fragen an einem Tag
  assert.equal(t.abzeichen.find((a) => a.id === "buecher")!.stufe, 1);
  assert.equal(f.quoteWoche, 100);
  assert.equal(f.abzeichen.find((a) => a.id === "siege")!.stufe, 1);
  assert.equal(t.abzeichen.find((a) => a.id === "siege")!.stufe, 0);
});

const l = (user_id: string, nr: number, bewertung: string) => ({ user_id, thema_id: "th", art: "katalog", nr, bewertung, created_at: "2026-12-01T10:00:00Z" });

test("Stärken tauschen und Vergleich je Fach", () => {
  const letzte = [l("fynn", 0, "richtig"), l("fynn", 1, "richtig"), l("tom", 1, "richtig"), l("fynn", 2, "falsch"), l("tom", 3, "richtig")];
  assert.deepEqual(staerkenVon(letzte, "fynn", "tom").map((x) => x.nr), [0]);
  assert.deepEqual(staerkenVon(letzte, "tom", "fynn").map((x) => x.nr), [3]);
  const k = sitztProKurs([{ id: "th", course_id: "vwl", anzahl: 4 }], letzte, ["tom", "fynn"]).get("vwl")!;
  assert.equal(k.gesamt, 4);
  assert.equal(k.sitzt.get("tom"), 2);
  assert.equal(k.sitzt.get("fynn"), 2);
});

test("zuletzt", () => {
  const j = Date.parse("2026-12-03T20:00:00Z");
  assert.equal(zuletztText(null, j), "noch nie gelernt");
  assert.equal(zuletztText("2026-12-03T19:59:30Z", j), "gerade eben");
  assert.equal(zuletztText("2026-12-03T19:30:00Z", j), "vor 30 Min.");
  assert.equal(zuletztText("2026-12-02T18:00:00Z", j), "gestern");
});
