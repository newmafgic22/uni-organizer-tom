import { test } from "node:test";
import assert from "node:assert/strict";
import { anstehend, klausurWecker, mitFristAlarm } from "../src/lib/erinnerungen.ts";
import { baueIcs, istFrist, type Termin } from "../src/lib/ical.ts";

const t = (x: Omit<Partial<Termin>, "start" | "ende"> & { titel: string; start: string; ende: string }): Termin => ({
  id: x.titel,
  ganztags: false,
  quelle: "portal2",
  ...x,
  start: new Date(x.start),
  ende: new Date(x.ende),
});

// Freitag, 4.12.2026, 14:00 Uhr Berlin
const jetzt = new Date("2026-12-04T13:00:00Z");
const vwl = t({ titel: "Klausur Grundlagen der Volkswirtschaftslehre", start: "2026-12-12T08:00:00Z", ende: "2026-12-12T10:00:00Z", ort: "A3 Hörsaal 001, Bibliotheksbereich" });
const bald = t({ titel: "Klausur Analysis", start: "2026-12-06T15:00:00Z", ende: "2026-12-06T16:30:00Z" });
const blatt = t({ titel: "Übungsblatt 9", quelle: "ilias", start: "2026-11-30T07:00:00Z", ende: "2026-12-06T22:55:00Z" });
const punkt = t({ titel: "Test 4", quelle: "ilias", start: "2026-12-05T22:59:00Z", ende: "2026-12-05T23:00:00Z" });
const sitzung = t({ titel: "Tutorium", quelle: "ilias", start: "2026-12-05T09:00:00Z", ende: "2026-12-05T10:30:00Z" });

test("istFrist: Zeitpunkte, Abgaben und lange ILIAS-Zeiträume, aber keine normalen Sitzungen", () => {
  assert.equal(istFrist(blatt), true);
  assert.equal(istFrist(punkt), true);
  assert.equal(istFrist(sitzung), false);
  assert.equal(istFrist(vwl), false);
  assert.equal(istFrist(t({ titel: "Abgabe Hausarbeit", quelle: "ilias", start: "2026-12-05T09:00:00Z", ende: "2026-12-05T10:00:00Z" })), true);
});

test("anstehend: Klausuren 3 Tage, Fristen 7 Tage voraus, Fristen am Tag des Endes", () => {
  const l = anstehend([vwl, bald, blatt, punkt, sitzung], jetzt);
  assert.deepEqual(l.map((e) => [e.art, e.titel, e.tag, e.inTagen]), [
    ["frist", "Test 4", "2026-12-05", 1], // endet 0:00 Uhr → zählt zum Vortag
    ["klausur", "Analysis", "2026-12-06", 2],
    ["frist", "Übungsblatt 9", "2026-12-06", 2],
  ]);
  // abgelaufene Frist und begonnene Klausur verschwinden
  assert.equal(anstehend([blatt, bald], new Date("2026-12-06T23:00:00Z")).length, 0);
  // gleiche Klausur aus zwei Quellen nur einmal
  assert.equal(anstehend([bald, { ...bald, id: "x" }], jetzt).length, 1);
});

test("klausurWecker: Eintrag am Vorabend 18 Uhr, Mitteilungen am Vorabend und 2 Stunden vorher", () => {
  const [w, ...rest] = klausurWecker([vwl, { ...vwl, id: "doppelt" }, sitzung], jetzt);
  assert.equal(rest.length, 0);
  assert.equal(w.titel, "Morgen um 09:00 Uhr: Klausur Grundlagen der Volkswirtschaftslehre");
  assert.equal(w.start.toISOString(), "2026-12-11T17:00:00.000Z");
  assert.deepEqual(w.alarme!.map((a) => a.wann.toISOString()), ["2026-12-11T17:00:00.000Z", "2026-12-12T06:00:00.000Z"]);
  assert.match(w.alarme![1].text, /In 2 Stunden: Klausur .* \(A3 Hörsaal 001\)/);
  // vergangene Klausuren und schon verstrichene Mitteilungen fallen weg
  assert.equal(klausurWecker([vwl], new Date("2026-12-12T09:00:00Z")).length, 0);
  assert.equal(klausurWecker([vwl], new Date("2026-12-11T20:00:00Z"))[0].alarme!.length, 1);
});

test("mitFristAlarm: 24 h und 2 h vor Fristende, landet als VALARM im Abo-Kalender", () => {
  const f = mitFristAlarm(blatt, jetzt);
  assert.deepEqual(f.alarme!.map((a) => a.wann.toISOString()), ["2026-12-05T22:55:00.000Z", "2026-12-06T20:55:00.000Z"]);
  assert.equal(mitFristAlarm(sitzung, jetzt).alarme, undefined);
  const ics = baueIcs([f]);
  assert.equal(ics.match(/BEGIN:VALARM/g)!.length, 2);
  assert.match(ics, /TRIGGER;VALUE=DATE-TIME:20261205T225500Z/);
  // ganztägige Frist: Vorabend 18 Uhr und am Tag um 9 Uhr
  const g = mitFristAlarm(t({ titel: "Abgabe Portfolio", quelle: "ilias", ganztags: true, start: "2026-12-07T23:00:00Z", ende: "2026-12-08T23:00:00Z" }), jetzt);
  assert.deepEqual(g.alarme!.map((a) => a.wann.toISOString()), ["2026-12-07T17:00:00.000Z", "2026-12-08T08:00:00.000Z"]);
});
