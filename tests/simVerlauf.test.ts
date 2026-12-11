import { test } from "node:test";
import assert from "node:assert/strict";
import { antwortSauber, fachDuelle, notenSchnitt, rundenDuelle, schwachstellen, simRangliste, simZeile, trend, verlaufPunkte, type SimZeile } from "../src/lib/simVerlauf.ts";
import { festNachThema } from "../src/lib/festeKlausuren.ts";

let n = 0;
const sim = (p: Partial<SimZeile>): SimZeile => ({
  id: `s${++n}`,
  user_id: "tom",
  course_id: "vwl",
  runde_id: null,
  created_at: `2026-12-${String(n).padStart(2, "0")}T10:00:00Z`,
  minuten: 120,
  dauer_sek: 0,
  punkte: 10,
  gesamt: 20,
  note: 4,
  details: [],
  ...p,
});
const fach = (s: SimZeile) => ({ vwl: "VWL", ana: "Analysis" })[s.course_id ?? ""] ?? null;

test("Zahlen aus der Datenbank (numeric als Text) werden umgewandelt", () => {
  const s = simZeile({ id: "x", user_id: "u", punkte: "12.5", gesamt: "30.0", note: "2.3", details: null, created_at: "2026-12-01" });
  assert.equal(s.punkte, 12.5);
  assert.equal(s.note, 2.3);
  assert.deepEqual(s.details, []);
});

test("Notenschnitt je Fach und gesamt (Fächer gleich gewichtet)", () => {
  const sims = [sim({ note: 2.0 }), sim({ note: 3.0 }), sim({ note: 1.0, course_id: "ana" }), sim({ note: 1.0, course_id: "weg" })];
  const s = notenSchnitt(sims, fach);
  assert.equal(s.faecher.find((f) => f.fach === "VWL")!.schnitt, 2.5);
  assert.equal(s.faecher.find((f) => f.fach === "VWL")!.beste, 2.0);
  assert.equal(s.faecher.find((f) => f.fach === "VWL")!.letzte, 3.0);
  assert.equal(s.faecher.find((f) => f.fach === "Analysis")!.anzahl, 1);
  // (2,5 + 1,0) / 2, nicht (2 + 3 + 1) / 3
  assert.equal(s.gesamt, 1.75);
  assert.equal(notenSchnitt([], fach).gesamt, null);
});

test("Schwachstellen: meiste verlorene Punkte zuerst, Kreuz-Punkte zählen genau", () => {
  const sims = [
    sim({ details: [
      { t: "a", n: 0, b: "falsch", max: 1 },
      { t: "a", n: 1, b: "falsch", max: 1 },
      { t: "b", n: 0, b: "richtig", max: 1 },
      { t: "b", n: 1, b: "teilweise", max: 2 },
      { t: "c", n: 0, b: "teilweise", max: 3, p: 2 },
      { t: "c", n: 1, b: "richtig", max: 3, p: 3 },
    ] }),
  ];
  const l = schwachstellen(sims, (d) => d.t);
  assert.deepEqual(l.map((x) => x.thema), ["a", "b", "c"]);
  assert.equal(l[0].quote, 100);
  assert.equal(l[1].verloren, 1);
  assert.equal(l[2].verloren, 1);
  // nur 1 Frage → zu wenig Daten
  assert.equal(schwachstellen([sim({ details: [{ t: "z", n: 0, b: "falsch", max: 1 }] })], (d) => d.t).length, 0);
});

test("Verlauf sortiert, Trend erkennt Verbesserung", () => {
  const sims = [3.7, 3.3, 3.0, 2.3, 2.0, 1.7].map((note, i) => sim({ note, created_at: `2026-11-${10 + i}T08:00:00Z` })).reverse();
  const p = verlaufPunkte(sims);
  assert.equal(p[0].note, 3.7);
  assert.equal(p.at(-1)!.note, 1.7);
  assert.ok(trend(p)! < 0);
  assert.equal(trend(p.slice(0, 3)), null);
});

test("Vergleich: Fach-Siege, gemeinsame Runden, Rangliste", () => {
  const sims = [
    sim({ user_id: "tom", note: 2.0 }),
    sim({ user_id: "fynn", note: 2.7 }),
    sim({ user_id: "tom", course_id: "ana", note: 3.0 }),
    sim({ user_id: "fynn", course_id: "ana", note: 3.0 }),
    sim({ user_id: "tom", runde_id: "r1", punkte: 15, note: 2.3 }),
    sim({ user_id: "fynn", runde_id: "r1", punkte: 17, note: 1.7 }),
    sim({ user_id: "fynn", runde_id: "r1", punkte: 20, note: 1.0 }), // zweiter Versuch derselben Runde zählt nicht
    sim({ user_id: "tom", runde_id: "r2", punkte: 5 }), // allein → kein Duell
  ];
  const schnitte = {
    tom: notenSchnitt(sims.filter((s) => s.user_id === "tom" && !s.runde_id), fach).faecher,
    fynn: notenSchnitt(sims.filter((s) => s.user_id === "fynn" && !s.runde_id), fach).faecher,
  };
  const f = fachDuelle(["tom", "fynn"], schnitte);
  assert.equal(f.find((x) => x.fach === "VWL")!.sieger, "tom");
  assert.equal(f.find((x) => x.fach === "Analysis")!.sieger, null);
  const r = rundenDuelle(sims, fach);
  assert.equal(r.length, 1);
  assert.equal(r[0].sieger, "fynn");
  assert.equal(r[0].ergebnisse.find((e) => e.user_id === "fynn")!.punkte, 17);
  const rang = simRangliste(["tom", "fynn"], { tom: 2.5, fynn: 2.85 }, { tom: 3, fynn: 3 }, f, r);
  // je 1 Punkt → besserer Gesamtschnitt entscheidet
  assert.equal(rang[0].user_id, "tom");
  assert.equal(rang[0].punkte, 1);
});

test("Antworten werden fürs Speichern aufgeräumt", () => {
  assert.deepEqual(antwortSauber([2, 0, 2, 15, -1, "x"]), [0, 2]);
  assert.deepEqual(antwortSauber([]), []);
  assert.equal(antwortSauber("  12,5 "), "12,5");
  assert.equal(antwortSauber("   "), undefined);
  assert.equal(antwortSauber("a".repeat(3000))!.length, 2000);
  assert.equal(antwortSauber(null), undefined);
});

test("Feste Klausur aus der Kennung", () => {
  const f = festNachThema("gvwl:3");
  assert.equal(f?.fach.kuerzel, "gvwl");
  assert.equal(f?.klausur.nr, 3);
  assert.ok(f!.klausur.aufgaben[0].t);
  assert.equal(festNachThema("qm:99"), null);
  assert.equal(festNachThema("1234-uuid"), null);
});
