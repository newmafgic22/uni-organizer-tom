import { test } from "node:test";
import assert from "node:assert/strict";
import { kurzListe, spalten, monatsTage, monatsStart, tageBis, inTagen } from "../src/lib/kalender.ts";

test("kurzListe fasst lange Themenlisten zusammen", () => {
  assert.equal(kurzListe(["Vorlesung 03"]), "Vorlesung 03");
  assert.equal(kurzListe(["Altklausur 1970", "Altklausur 2014 T1", "Altklausur 2014 T2"]), "3 Altklausuren");
  assert.equal(kurzListe(["Altklausur 2025 T1", "Altklausur 2025 T2", "Kapitel 23", "Kapitel 24", "Kapitel 28"]), "2 Altklausuren, Kapitel 23–28");
  assert.equal(kurzListe(["Kapitel 29", "Kapitel 35", "Makroökonomik: Einführung", "Vorlesung 01"]), "Kapitel 29–35, Makroökonomik: Einführung, Vorlesung 01");
  assert.equal(kurzListe(["Vorlesung 05 (Teil 1)", "Vorlesung 05 (Teil 2)", "Vorlesung 05 (Teil 3)"]), "Vorlesung 05");
});

test("spalten legt Überschneidungen nebeneinander", () => {
  assert.deepEqual(spalten([{ von: 600, bis: 690 }, { von: 720, bis: 810 }]), [{ spalte: 0, von: 1 }, { spalte: 0, von: 1 }]);
  assert.deepEqual(spalten([{ von: 600, bis: 690 }, { von: 630, bis: 720 }, { von: 700, bis: 760 }]), [
    { spalte: 0, von: 2 },
    { spalte: 1, von: 2 },
    { spalte: 0, von: 2 },
  ]);
});

test("Monatsblatt hat volle Wochen", () => {
  const t = monatsTage("2026-12-03");
  assert.equal(t[0], "2026-11-30");
  assert.equal(t[t.length - 1], "2027-01-03");
  assert.equal(t.length, 35);
  assert.equal(monatsStart("2026-12-03", 1), "2027-01-01");
  assert.equal(monatsTage("2027-02-10").length, 28);
});

test("Tage bis zur Klausur", () => {
  assert.equal(tageBis("2026-12-03", "2026-12-12"), 9);
  assert.equal(inTagen(0), "heute");
  assert.equal(inTagen(1), "morgen");
  assert.equal(inTagen(9), "in 9 Tagen");
});
