import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GVWL_KLAUSUR_2026,
  GVWL_KLAUSUR_2026_FEST,
  KLAUSUR_2026_NR,
  auswerten,
  eintragSaeubern,
  passtSuche,
  teilVon,
} from "../src/lib/gvwlKlausur2026.ts";
import { festeKarten, festesFach, festNachThema } from "../src/lib/festeKlausuren.ts";

test("echte GVWL-Klausur 12.12.2026: 30 Aufgaben im Klausurformat, eindeutige Nummern", () => {
  const a = GVWL_KLAUSUR_2026;
  assert.equal(a.length, 30);
  assert.equal(new Set(a.map((x) => x.id)).size, 30);
  const anzahl = (teil: string) => a.filter((x) => teilVon(x.id) === teil).length;
  assert.deepEqual([anzahl("mikro-mc"), anzahl("mikro-rechnen"), anzahl("makro-mc"), anzahl("makro-rechnen")], [11, 4, 11, 4]);
  for (const x of a) {
    assert.ok(x.t.startsWith(teilVon(x.id).startsWith("mikro") ? "Mikro · " : "Makro · "), x.id);
    assert.ok(x.f.length > 20 && x.e.length > 20, x.id);
    assert.ok(!/\$/.test(x.f + x.e + (x.o ?? []).join("")), "kein $ " + x.id);
    if (teilVon(x.id).endsWith("mc")) {
      assert.equal(x.o?.length, 4, x.id);
      assert.equal(new Set(x.o).size, 4, x.id);
      assert.ok(typeof x.r === "number" && x.r >= 0 && x.r <= 3, x.id);
    } else assert.ok(Number.isFinite(x.z) && !x.o, x.id);
  }
});

test("Lösungen wie von Ace angegeben (Buchstaben a–d) und Rechenaufgaben nachgerechnet", () => {
  const nach = new Map(GVWL_KLAUSUR_2026.map((x) => [x.id, x]));
  const mc: Record<string, string> = {
    "1.1": "b", "1.2": "c", "1.3": "d", "1.4": "c", "1.5": "d", "1.6": "c", "1.7": "c", "1.8": "b", "1.9": "a", "1.10": "d", "1.11": "d",
    "3.1": "b", "3.2": "b", "3.3": "a", "3.4": "b", "3.5": "a", "3.6": "b", "3.7": "b", "3.8": "d", "3.9": "b", "3.10": "c", "3.11": "b",
  };
  for (const [id, b] of Object.entries(mc)) assert.equal(nach.get(id)!.r, "abcd".indexOf(b), id);

  // 2.1 K = 400 + 4Q², Minimum der DK bei Q = √(400/4) = 10
  const q21 = Math.sqrt(400 / 4);
  assert.equal(nach.get("2.1")!.z, 400 + 4 * q21 ** 2);
  // 2.2 Importe beim Weltmarktpreis 50
  assert.equal(nach.get("2.2")!.z, 500 - 5 * 50 - (4 * 50 - 40));
  // 2.3 GE = 10 − 2Q/3 = 2 → Q = 12, P = 10 − Q/3
  const q23 = ((10 - 2) * 3) / 2;
  assert.equal(nach.get("2.3")!.z, 10 - q23 / 3);
  // 2.4 GG: 120 − 2P = 4P; Höchstpreis 15 → QS = 60, Zahlungsbereitschaft bei 60
  const pGG = 120 / 6, qGG = 4 * pGG, qH = 4 * 15, pZB = (120 - qH) / 2;
  assert.equal(nach.get("2.4")!.z, 0.5 * (qGG - qH) * (pZB - 15));
  // 1.7 Cournot: qA = (110 − qB)/2, qB = (100 − qA)/2
  const qA = (110 - 50) / (2 - 0.5), qB = (100 - qA) / 2, P = 120 - qA - qB;
  assert.deepEqual([qA, qB, P, (P - 10) * qA + (P - 20) * qB], [40, 30, 50, 2500]);
  assert.equal((65 - 10) * 55, 3025); // A als Monopolist
  // 3.3 realer Preis, 3.5 Ersparnis, 3.7 Quantitätsgleichung
  assert.ok(Math.abs(60 / 50 / 1.25 - 0.96) < 1e-12);
  assert.deepEqual([2000 - 350 - 1300, 350 - 400, 2000 - 350 - 1300 + 350 - 400], [350, -50, 300]);
  assert.equal(6 + 2 - 1, 7);
  // 4.1 reales Wachstum, 4.2 Steady State, 4.3 Lager, 4.4 Erwerbslosenquote
  assert.equal(nach.get("4.1")!.z, Math.round((1012 / 800 / 1.1 - 1) * 10000) / 100);
  assert.equal(nach.get("4.2")!.z, (0.4 / 0.02) ** 2);
  assert.equal(nach.get("4.3")!.z, 500 + 100);
  assert.equal(nach.get("4.4")!.z, (10 / (30 + 10)) * 100);
});

test("Auswertung: 1 Punkt je Aufgabe, keine Minuspunkte, leer = 0, Zahl mit Rundungstoleranz", () => {
  const leer = auswerten({});
  assert.deepEqual([leer.punkte, leer.max, leer.prozent, leer.eingetragen, leer.bestanden], [0, 30, 0, 0, false]);

  // alles richtig
  const alle: Record<string, number | string> = {};
  for (const x of GVWL_KLAUSUR_2026) alle[x.id] = x.z !== undefined ? String(x.z).replace(".", ",") : (x.r as number);
  const voll = auswerten(alle);
  assert.deepEqual([voll.punkte, voll.prozent, voll.bestanden], [30, 100, true]);
  assert.deepEqual(voll.teile.map((t) => [t.teil, t.punkte, t.max]), [["mikro-mc", 11, 11], ["mikro-rechnen", 4, 4], ["makro-mc", 11, 11], ["makro-rechnen", 4, 4]]);

  // falsch und leer kosten nichts extra
  const gemischt = auswerten({ "1.1": 1, "1.2": 0, "1.3": "leer", "2.1": "800,00", "2.2": "89", "4.1": "15 %", "4.3": "600 €", "3.3": 0 });
  assert.equal(gemischt.punkte, 5);
  assert.equal(gemischt.eingetragen, 8);
  const st = new Map(gemischt.aufgaben.map((x) => [x.id, x.status]));
  assert.deepEqual([st.get("1.1"), st.get("1.2"), st.get("1.3"), st.get("2.2"), st.get("4.4")], ["richtig", "falsch", "leer", "falsch", "leer"]);
  // 15 von 30 = genau die Bestehensgrenze
  const haelfte: Record<string, number> = {};
  GVWL_KLAUSUR_2026.filter((x) => x.o).slice(0, 15).forEach((x) => (haelfte[x.id] = x.r as number));
  assert.equal(auswerten(haelfte).bestanden, true);
});

test("gespeicherte Einträge werden gesäubert", () => {
  const e = eintragSaeubern({ a: { "1.1": 2, "1.2": 7, "2.1": " 800 ", "2.2": 5, "3.1": "leer", "9.9": 1, "1.4": "x" }, ausgewertet: true });
  assert.deepEqual(e.a, { "1.1": 2, "2.1": " 800 ", "3.1": "leer" });
  assert.equal(e.ausgewertet, true);
  assert.deepEqual(eintragSaeubern(null), { a: {}, s: {}, ausgewertet: false, zeit: undefined });
});

test("selbst bewerten: zählt vor dem Eintrag, bei Rechen- und Ankreuz-Aufgaben, wird gesäubert", () => {
  const zahl = GVWL_KLAUSUR_2026.filter((a) => a.z !== undefined);
  const mc = GVWL_KLAUSUR_2026.find((a) => a.o && typeof a.r === "number")!;
  assert.ok(zahl.length >= 2);
  const [z1, z2] = zahl;
  // ohne Eintrag, aber selbst "gewusst" = 1 Punkt
  const e1 = auswerten({}, undefined, { [z1.id]: "richtig" });
  assert.equal(e1.punkte, 1);
  assert.equal(e1.eingetragen, 1);
  assert.equal(e1.aufgaben.find((x) => x.id === z1.id)!.selbst, true);
  // richtige Zahl, aber selbst "nicht gewusst" = 0 Punkte
  const e2 = auswerten({ [z2.id]: String(z2.z) }, undefined, { [z2.id]: "falsch" });
  assert.equal(e2.punkte, 0);
  assert.equal(e2.aufgaben.find((x) => x.id === z2.id)!.status, "falsch");
  // ohne Selbstbewertung zählt die Zahl
  assert.equal(auswerten({ [z2.id]: String(z2.z) }).punkte, 1);
  // auch bei Ankreuz-Aufgaben zählt die Selbstbewertung
  assert.equal(auswerten({}, undefined, { [mc.id]: "richtig" }).punkte, 1);
  assert.equal(auswerten({ [mc.id]: mc.r as number }, undefined, { [mc.id]: "falsch" }).punkte, 0);
  const s = eintragSaeubern({ a: {}, s: { [z1.id]: "richtig", [z2.id]: "vielleicht", [mc.id]: "richtig", "9.9": "falsch" } });
  assert.deepEqual(s.s, { [z1.id]: "richtig", [mc.id]: "richtig" });
});

test("Suche findet Fragen über Stichworte in Frage und Antworten (ohne Umlaut-Unterschiede)", () => {
  const treffer = (s: string) => GVWL_KLAUSUR_2026.filter((x) => passtSuche(x, s)).map((x) => x.id);
  assert.deepEqual(treffer("cournot"), ["1.7"]);
  assert.deepEqual(treffer("Döner"), ["2.4"]);
  assert.deepEqual(treffer("doener"), ["2.4"]);
  assert.ok(treffer("Snickers").includes("4.3"));
  assert.ok(treffer("Hayek").includes("1.11")); // steht nur in einer Antwort
  assert.equal(treffer("").length, 30);
});

test("als Altklausur/Probeklausur Nr. 11 bei GVWL, Antworten zählen wie normale Fragen", () => {
  const fach = festesFach("Grundlagen der Volkswirtschaftslehre [V] (HWS 2026)")!;
  assert.equal(fach.kuerzel, "gvwl");
  assert.ok(fach.klausuren.some((k) => k.nr === KLAUSUR_2026_NR && k.titel.includes("12.12.2026")));
  assert.equal(new Set(fach.klausuren.map((k) => k.nr)).size, fach.klausuren.length);
  const karten = festeKarten(fach, KLAUSUR_2026_NR, "kurs-1");
  assert.equal(karten.length, 30);
  assert.ok(karten.every((k) => k.festKlausur === `gvwl:${KLAUSUR_2026_NR}`));
  assert.equal(karten.filter((k) => "zahl" in k && k.zahl).length, 8);
  assert.equal(karten.filter((k) => "einzeln" in k && k.einzeln).length, 22);
  assert.equal(festNachThema(`gvwl:${KLAUSUR_2026_NR}`)?.klausur, GVWL_KLAUSUR_2026_FEST);
});
