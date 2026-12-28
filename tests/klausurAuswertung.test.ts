import { test } from "node:test";
import assert from "node:assert/strict";
import { AUSWERT_KLAUSUREN, auswertKlausur, eintragSchluessel, leseEintrag, vergleichSpalten, werteAus } from "../src/lib/klausurAuswertung.ts";
import { ANA_2026_ID } from "../src/lib/ana/klausur2026.ts";
import { auswerten, type Eintrag } from "../src/lib/gvwlKlausur2026.ts";
import { echteKlausurenFuer, echteVersion } from "../src/lib/echteKlausuren.ts";
import { festeKarten, festesFach } from "../src/lib/festeKlausuren.ts";
import type { SimZeile } from "../src/lib/simVerlauf.ts";

const ana = auswertKlausur(ANA_2026_ID);
/** erste n Aufgaben richtig, der Rest falsch angekreuzt */
const kreuze = (n: number) => Object.fromEntries(ana.aufgaben.map((a, i) => [a.id, i < n ? (a.r as number) : ((a.r as number) + 1) % 4]));

test("Analysis: 25 Punkte, bestanden ab 13, Teile ergeben zusammen die Punkte", () => {
  const e13 = werteAus(ana, kreuze(13));
  assert.deepEqual([e13.punkte, e13.max, e13.prozent, e13.bestanden, e13.eingetragen], [13, 25, 52, true, 25]);
  assert.equal(werteAus(ana, kreuze(12)).bestanden, false);
  assert.equal(e13.teile.reduce((s, t) => s + t.max, 0), 25);
  assert.equal(e13.teile.reduce((s, t) => s + t.punkte, 0), 13);
  assert.ok(e13.teile.every((t) => t.max > 0));
});

test("GVWL: gleiche Punkte wie bisher", () => {
  const g = AUSWERT_KLAUSUREN[0];
  const a = Object.fromEntries(g.aufgaben.slice(0, 18).map((x) => [x.id, x.z !== undefined ? String(x.z).replace(".", ",") : (x.r as number)]));
  const neu = werteAus(g, a);
  const alt = auswerten(a);
  assert.deepEqual([neu.punkte, neu.prozent, neu.bestanden], [18, alt.prozent, true]);
  assert.equal(alt.punkte, 18);
  assert.deepEqual(neu.teile, alt.teile);
  assert.equal(auswertKlausur("gibt-es-nicht"), g);
});

test("Eintrag lesen: nur Aufgaben der jeweiligen Klausur, Freigabe nur bei true", () => {
  const roh = { [eintragSchluessel(ana.id)]: { a: { "1": 0, "26": 1, "1.1": 2, "2": 9 }, geteilt: "ja", ausgewertet: true } };
  const e = leseEintrag(ana, roh);
  assert.deepEqual(e.a, { "1": 0 });
  assert.ok(!e.geteilt);
  assert.equal(leseEintrag(ana, { [eintragSchluessel(ana.id)]: { a: {}, geteilt: true } }).geteilt, true);
  assert.deepEqual(leseEintrag(ana, null).a, {});
});

test("Vergleich: fremde Ergebnisse nur nach Freigabe, erster Versuch der Simulation zählt", () => {
  const personen = [{ id: "f" }, { id: "t" }];
  const eintrag = (n: number, x: Partial<Eintrag>): Eintrag => ({ a: kreuze(n), ausgewertet: true, ...x });
  const sim = (id: string, wer: string, am: string, richtig: number, t = ana.simThema) =>
    ({ id, user_id: wer, created_at: am, details: ana.aufgaben.map((_, n) => ({ t, n, b: n < richtig ? "richtig" : "falsch", max: 1 })).reverse() }) as unknown as SimZeile;
  const sims = [sim("2", "f", "2027-01-03", 20), sim("1", "f", "2027-01-02", 9), sim("0", "f", "2027-01-01", 25, "ana:1")];

  const zu = vergleichSpalten(ana, "f", personen, new Map([["t", eintrag(13, {})]]), sims);
  assert.deepEqual(zu.map((s) => [s.userId, s.art, s.punkte]), [["f", "simulation", 9]]);

  const offen = vergleichSpalten(ana, "f", personen, new Map([["t", eintrag(13, { geteilt: true })]]), sims);
  assert.deepEqual(offen.map((s) => [s.userId, s.art, s.punkte, s.bestanden]), [["f", "simulation", 9, false], ["t", "klausur", 13, true]]);
  assert.equal(offen[0].je.indexOf(0), 9);
  assert.ok(!JSON.stringify(offen).includes('"a"'), "keine Antworten im Vergleich");

  assert.equal(vergleichSpalten(ana, "t", personen, new Map([["t", eintrag(13, {})]]), []).length, 1, "das eigene Ergebnis sieht man immer");
  assert.equal(vergleichSpalten(ana, "f", personen, new Map([["t", eintrag(13, { geteilt: true, ausgewertet: false })]]), []).length, 0);
});

test("Simulation und Auswertung benutzen dieselbe Klausur in derselben Reihenfolge", () => {
  for (const k of AUSWERT_KLAUSUREN) {
    const [kuerzel, nr] = k.simThema.split(":");
    const fach = festesFach(k.fachName)!;
    assert.equal(fach.kuerzel, kuerzel);
    assert.deepEqual(festeKarten(fach, Number(nr), "x").map((x) => x.frage), k.aufgaben.map((a) => a.f));
    assert.ok(echteKlausurenFuer(k.fachName).some((e) => e.id === k.id && e.eintragen));
  }
});

test("Altklausuren-Liste: eigene Version zuerst und beschriftet", () => {
  assert.deepEqual(echteVersion("Analysis", "Altklausur 2026 (Version B)", "Toms"), { rang: 0, text: "Klausur 17.12.2026, Version B (Toms Klausur)" });
  assert.deepEqual(echteVersion("Analysis", "Altklausur 2026 (Version A)", "Toms"), { rang: 1, text: "Klausur 17.12.2026, Version A" });
  assert.equal(echteVersion("Analysis", "Altklausur HWS 2025 T2 (03.02.2026)", "Toms"), null);
  assert.equal(echteVersion("Quantitative Methoden", "Altklausur 2026 (Version B)", "Toms"), null);
});
