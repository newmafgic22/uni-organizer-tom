import { test } from "node:test";
import assert from "node:assert/strict";
import { GVWL_PROBEKLAUSUREN, leseZahl, zahlRichtig } from "../src/lib/gvwlProbeklausuren.ts";

test("10 GVWL-Probeklausuren im echten Format: je 15 Mikro/Makro, davon 11 MC (genau 1 von 4) und 4 Zahl", () => {
  assert.equal(GVWL_PROBEKLAUSUREN.length, 10);
  assert.deepEqual(GVWL_PROBEKLAUSUREN.map((k) => k.nr), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const k of GVWL_PROBEKLAUSUREN) {
    assert.equal(k.aufgaben.length, 30, k.titel);
    for (const teil of ["Mikro", "Makro"]) {
      const a = k.aufgaben.filter((x) => x.t.startsWith(teil + " · "));
      assert.equal(a.length, 15, `${k.titel} ${teil}`);
      assert.equal(a.filter((x) => x.o).length, 11, `${k.titel} ${teil} MC`);
      assert.equal(a.filter((x) => x.z !== undefined).length, 4, `${k.titel} ${teil} Zahl`);
    }
    // Mikro zuerst, dann Makro
    assert.ok(k.aufgaben.slice(0, 15).every((x) => x.t.startsWith("Mikro")), k.titel);
    for (const x of k.aufgaben) {
      assert.ok(x.f.length > 20 && x.e.length > 20, x.f);
      if (x.o) {
        assert.equal(x.o.length, 4);
        assert.ok(typeof x.r === "number" && x.r >= 0 && x.r <= 3, x.f);
        assert.equal(new Set(x.o).size, 4, x.f);
        assert.equal(x.z, undefined);
      } else assert.ok(Number.isFinite(x.z), x.f);
      assert.ok(!/\$/.test(x.f + x.e + (x.o ?? []).join("")), "kein $ (wäre eine Formel): " + x.f);
    }
    // richtige Antwort nicht immer an derselben Stelle
    assert.ok(new Set(k.aufgaben.filter((x) => x.o).map((x) => x.r)).size >= 3, k.titel);
  }
});

test("Rechenaufgaben nachgerechnet", () => {
  const z = (nr: number) => GVWL_PROBEKLAUSUREN[nr - 1].aufgaben.filter((x) => x.z !== undefined).map((x) => x.z!);
  const r2 = (x: number) => Math.round(x * 100) / 100;
  assert.deepEqual(z(1), [0.5 * 60 * (60 - 30), r2((10 / 45) / (2 / 11)), 0.5 * 10 * (40 - 35), 30 * 13 - (100 + 4 * 13 + 13 * 13), 600 + 200 + 250 + 150 - 180, r2((11 / 9 - 1) * 100), 500 / 0.1, 40 / (1 - 0.8)].map(r2));
  assert.deepEqual(z(2), [200 - 4 * 20 - (6 * 20 - 50), r2((1 / 10.5) / (400 / 2200)), 0.5 * 20 * 40, 100 - 2 * 20, r2((1320 / 1200) * 100), 35, r2((3 / 45) * 100), (1.2 * 2000) / 800].map(r2));
  assert.deepEqual(z(3), [0.5 * 30 * 15, 6 * (120 - 2 * 33), 50 / 5 + 2 * 5, r2((20 / 110) / (1 / 4.5)), 6 - 2.5, 5000 - 3500 - 900, (250 - 0.2 * 1000) / 0.2, (0.75 * 20) / 0.25].map(r2));
  assert.deepEqual(z(4), [r2((10 / 65) / (2 / 7)), 0.5 * 40 * 40 + 0.5 * 40 * 20, 10 * (200 - 100 - (100 - 40)), 70 * 15 - (200 + 150 + 2 * 225), ((2070 - 2000) / 2000) * 100, (283.5 / 270 - 1) * 100, 300 / 0.04, -30 / 0.4].map(r2));
  assert.deepEqual(z(5), [40 - 20, (100 - 120 / 2) * 4, 0.5 * 50 * 50, 35, 300 - 120, (1.2 * 126) / 70, 50 * 0.95, 7 - 3].map(r2));
  assert.deepEqual(z(6), [(150 + 25) / 5, r2((30 / 95) / (5 / 22.5)), (100 + 3 * 10) / 5 - 100 / 5, (50 - 20) * 30 - 300, 3000 - 1800 - 500 - -50, r2(((100 * 3 + 50 * 4) / (100 * 2 + 50 * 3)) * 100), ((36 + 3) / 60) * 100, -20 / 0.05].map(r2));
  assert.deepEqual(z(7), [0.5 * 40 * 40 - 0.5 * 30 * 30, 14 - 2, 0.5 * 10 * (30 - 20) + 0.5 * 10 * (80 - 70), 0.5 * 12 * (72 / 2 - 60 / 2), (130 / 125 - 1) * 100, 800 - 650, 2 + 3.5, 150 * (1 - 0.7)].map(r2));
  assert.deepEqual(z(8), [4 * ((180 + 20) / 8) - 20, 0.5 * 15 * (60 - (90 - (90 + 30) / 3)), 10 * 4 - (5 * 4 + 5 * 2), 80 * 20 - 20 * 20, 3600e9 / 80e6, r2(((3300 / 115) / (3000 / 100) - 1) * 100), 2.2 - 0.04 * 44, (550 * 4) / 1000].map(r2));
  assert.deepEqual(z(9), [0.5 * (4 * 20 - 30) * (20 - 30 / 4), 10 * (200 - 10 * 10) - 14 * (200 - 10 * 14), ((92 / 4 - 80 / 4) / 4) * 100, 25 * 10 - (100 + 5 * 10 + 10 * 10), 3800 + 250 - 50, r2(((3 * 9 + 2 * 12) / (3 * 8 + 2 * 10)) * 100), 1 / 0.125, 50 / (1 - 0.8) - (0.8 * 50) / (1 - 0.8)].map(r2));
  assert.deepEqual(z(10), [50 - 25 + (40 - 25) + (30 - 25), 125 / 5, 120 / 8, 0.5 * (60 - 40) * (50 - 40), (1.04 * 1.05 - 1) * 100, 260 / 200, (2.1 / (0.6 * 70)) * 100, 1 - 1 / 2.5].map(r2));
  // Gleichgewichte und Bedingungen aus den Aufgabentexten
  assert.equal(150 - 3 * 35, 2 * 35 - 25); // P6: Qd = Qs bei 35
  assert.equal(120 - 2 * 25, 4 * 25 - 30); // P9: Gleichgewicht 25, Höchstpreis 20 bindet
  assert.equal(100 - 2 * 25, 3 * 25 - 25); // P10: neues Gleichgewicht bei 25
  assert.equal(5 + 2 * 10, 100 / 10 + 5 + 10); // P9: MC = ATC bei Q = 10
  assert.ok(Math.abs(Math.log(2) / Math.log(1.02) - 35) < 0.5);
});

test("Zahl-Eingabe lesen und mit Rundungstoleranz bewerten", () => {
  assert.equal(leseZahl("22,22 %"), 22.22);
  assert.equal(leseZahl("1.250"), 1250);
  assert.equal(leseZahl("1.250,5"), 1250.5);
  assert.equal(leseZahl("0.54"), 0.54);
  assert.equal(leseZahl("−75"), -75);
  assert.equal(leseZahl("5000 Mio."), 5000);
  assert.equal(leseZahl(""), null);
  assert.equal(leseZahl("abc"), null);
  assert.ok(zahlRichtig("1,22", 1.22));
  assert.ok(zahlRichtig("1,2222", 1.22));
  assert.ok(!zahlRichtig("1,3", 1.22));
  assert.ok(zahlRichtig("6,66", 6.67));
  assert.ok(!zahlRichtig("6,5", 6.67));
  assert.ok(zahlRichtig("900", 900));
  assert.ok(!zahlRichtig("905", 900));
  assert.ok(!zahlRichtig("75", -75));
  assert.ok(zahlRichtig("35,5", 35, 0.5));
});

test("Probeklausur- und Simulationsseite kommen mit 10 GVWL-Probeklausuren plus echter Klausur (Nr. 11) zurecht", async () => {
  const { festesFach, festeKlausur, festeKarten, FEST_THEMA } = await import("../src/lib/festeKlausuren.ts");
  const fach = festesFach("Grundlagen der Volkswirtschaftslehre [V] (HWS 2026)")!;
  assert.equal(fach.klausuren.length, 11);
  for (let nr = 1; nr <= 11; nr++) {
    assert.equal(festeKlausur(fach, nr).nr, nr);
    const karten = festeKarten(fach, nr, "kurs");
    assert.equal(karten.length, 30);
    assert.equal(karten.filter((k) => "zahl" in k && k.zahl).length, 8);
    // Kennung in gemeinsamen Runden ("gvwl:10") wird erkannt und liefert die richtige Nummer
    assert.equal(Number(`gvwl:${nr}`.match(FEST_THEMA)?.[2]), nr);
  }
  // „Weiter mit …“ springt nach der echten Klausur (11) wieder auf 1
  assert.equal((11 % fach.klausuren.length) + 1, 1);
  assert.equal((5 % fach.klausuren.length) + 1, 6);
});
