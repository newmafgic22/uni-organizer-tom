import { test } from "node:test";
import assert from "node:assert/strict";
import { klausurDatumMitZweit, naechstePruefung, schautMitglied, zweittermine, zweitterminFuer } from "../src/lib/zweittermine.ts";
import { istKlausur } from "../src/lib/ical.ts";
import { klausurFuer } from "../src/lib/lernen.ts";
import { ladeErledigt } from "../src/lib/erledigt.ts";
import { anstehend, klausurWecker } from "../src/lib/erinnerungen.ts";
import { tagKey } from "../src/lib/zeit.ts";
import { kurz, kursFarbe } from "../src/lib/farben.ts";

const JETZT = Date.parse("2026-12-28T10:00:00Z");
const QM = "CC 303 Quantitative Methoden VL [V] (HWS 2026)";
const ANA = "Analysis [V] (HWS 2026)";

test("QM hat für alle einen Zweittermin, Analysis nur für Mitglieder", () => {
  assert.equal(zweitterminFuer(QM, false, JETZT)?.tag, "2027-02-08");
  assert.equal(zweitterminFuer(QM, true, JETZT)?.tag, "2027-02-08");
  assert.equal(zweitterminFuer(ANA, false, JETZT), undefined);
  assert.equal(zweitterminFuer(ANA, true, JETZT)?.tag, "2027-02-06");
  assert.equal(zweitterminFuer("Grundlagen der Volkswirtschaftslehre", true, JETZT), undefined);
  assert.equal(zweitterminFuer(QM, true, Date.parse("2027-02-09T10:00:00Z")), undefined);
  // Tag noch offen: bis zum letzten möglichen Tag aktiv
  assert.ok(zweitterminFuer(ANA, true, Date.parse("2027-02-12T10:00:00Z")));
});

test("Zweittermine sind Klausuren im Kalender und passen zum Kurs", () => {
  const alle = zweittermine(true);
  assert.equal(alle.length, 2);
  assert.ok(alle.every(istKlausur));
  assert.equal(tagKey(klausurFuer(QM, alle)!.start), "2027-02-08");
  assert.equal(tagKey(klausurFuer(ANA, alle)!.start), "2027-02-06");
  assert.equal(kurz(alle[0].titel), "QM (2. Termin)");
  assert.equal(kursFarbe(alle[0].titel), kursFarbe("Quantitative Methoden"));
  assert.equal(kursFarbe(alle[1].titel), kursFarbe("Analysis"));
  assert.equal(zweittermine(false).length, 1);
});

test("Portal2 gewinnt: neue Anmeldung ersetzt den Eintrag, der alte Termin nicht", () => {
  const alt = { titel: "Klausur Quantitative Methoden", start: new Date("2026-12-18T15:00:00Z") };
  const neu = { titel: "Klausur Quantitative Methoden", start: new Date("2027-02-08T13:00:00Z") };
  assert.equal(zweittermine(false, [alt]).length, 1);
  assert.equal(zweittermine(false, [alt, neu]).length, 0);
});

test("Keine falsche Mitteilung, solange der Tag offen ist", () => {
  const abends = new Date("2027-02-05T10:00:00Z");
  assert.deepEqual(klausurWecker(zweittermine(true), abends).map((t) => t.titel), ["Morgen: Klausur Quantitative Methoden"]);
  assert.ok(anstehend(zweittermine(true), abends).every((e) => !/Analysis/.test(e.titel)));
});

test("Klausurdatum springt nach dem ersten Termin auf den zweiten", () => {
  assert.equal(klausurDatumMitZweit(QM, "2026-12-30T15:00:00Z", false, JETZT), "2026-12-30T15:00:00Z");
  assert.equal(tagKey(new Date(klausurDatumMitZweit(QM, "2026-12-18T15:00:00Z", false, JETZT)!)), "2027-02-08");
  assert.equal(klausurDatumMitZweit(ANA, "2026-12-17T15:00:00Z", false, JETZT), "2026-12-17T15:00:00Z");
});

test("Prüfung für Steckbrief, Fakten und Notenrechner", () => {
  const p = [{ titel: "Quantitative Methoden", beginn: "2026-12-18T15:00:00Z", raum: "SN 163" }];
  const m = /Quantitative Methoden/i;
  assert.equal(naechstePruefung(QM, m, p, false, Date.parse("2026-12-10T10:00:00Z")), p[0]);
  assert.match(naechstePruefung(QM, m, p, false, JETZT)!.hinweis!, /2\. Termin/);
  const portal = [...p, { titel: "Quantitative Methoden", beginn: "2027-02-08T13:00:00Z", raum: "A 3" }];
  assert.equal(naechstePruefung(QM, m, portal, false, JETZT), portal[1]);
  assert.equal(naechstePruefung(QM, m, portal, false, Date.parse("2027-02-20T10:00:00Z")), portal[1]);
  assert.equal(naechstePruefung(ANA, /^Analysis/i, [], false, JETZT), null);
});

test("Erledigt: Tom lernt nur QM weiter, ein Mitglied QM und Analysis", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: JETZT });
  const daten: Record<string, unknown> = {
    user_settings: {},
    courses: [{ id: "qm", name: QM, klausur_datum: null }, { id: "ana", name: ANA, klausur_datum: null }],
    pruefungstermine: [{ titel: "Quantitative Methoden", beginn: "2026-12-18T15:00:00Z", ende: "2026-12-18T15:45:00Z" }, { titel: "Analysis", beginn: "2026-12-17T15:00:00Z", ende: "2026-12-17T16:30:00Z" }],
    lernthemen: [],
  };
  const db = {
    from: (tab: string) => {
      const q: Record<string, unknown> = { then: (ok: (x: unknown) => void) => ok({ data: daten[tab] }) };
      for (const f of ["select", "eq", "not", "limit", "maybeSingle"]) q[f] = () => q;
      return q;
    },
  };
  const tom = await ladeErledigt(db, "tom");
  assert.deepEqual([tom.get("qm")!.erledigt, tom.get("ana")!.erledigt], [false, true]);
  const mitglied = await ladeErledigt(db, "fynn", "tom");
  assert.deepEqual([mitglied.get("qm")!.erledigt, mitglied.get("ana")!.erledigt], [false, false]);
  assert.equal(await schautMitglied({ auth: { getClaims: async () => ({ data: { claims: { sub: "x", app_metadata: { besitzer: "tom" } } }, error: null }) } }), true);
});
