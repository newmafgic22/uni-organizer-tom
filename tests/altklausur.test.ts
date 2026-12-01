import { test } from "node:test";
import assert from "node:assert/strict";
import { altklausurTermine, altklausurTitel, istAltklausur, vorlesungFinden } from "../src/lib/altklausur.ts";

const d = (dateiname: string, ordner = "Alte Klausuren") => ({ id: dateiname, ordner, dateiname });

test("Altklausuren nach Termin gruppieren, Lösung ist Hauptdatei", () => {
  const t = altklausurTermine([
    d("Klausur_GVWL_2019_T1_A.pdf"),
    d("Klausur_GVWL_2019_T1_Musterloesung.pdf"),
    d("Klausur_GVWL_2020_T1.pdf"),
    d("Klausur_GVWL_2020_T1_Loesungen.pdf"),
    d("Klausur_GVWL_2025_T2_Musterloesung.pdf"),
    d("FiMa_2017_1.pdf", "Altklausuren/Klausuren"),
    d("FiMa_2017_1_Loesung.pdf", "Altklausuren/Lösungen"),
    d("Deckblatt Klausur mit Rundungsregeln.pdf", "Informationen zur Klausur"),
    d("Uebung_6_Altklausur.pdf", "Übung"),
  ]);
  assert.deepEqual(
    t.map((x) => [x.titel, x.haupt.dateiname, x.partner.length]),
    [
      ["Altklausur 2025 T2", "Klausur_GVWL_2025_T2_Musterloesung.pdf", 0],
      ["Altklausur 2020 T1", "Klausur_GVWL_2020_T1_Loesungen.pdf", 1],
      ["Altklausur 2019 T1", "Klausur_GVWL_2019_T1_Musterloesung.pdf", 1],
      ["Altklausur 2017 (1)", "FiMa_2017_1_Loesung.pdf", 1],
    ],
  );
});

test("Titel und Erkennung", () => {
  assert.equal(altklausurTitel("AlleAltenKlausurenInEinerDateiAnalysis26.pdf"), "Altklausur AlleAltenKlausurenInEinerDateiAnalysis26");
  assert.equal(istAltklausur(d("zu Kapitel 2 (Handelseffekte)_ Autor et al. (2016)_ The China Shock.pdf", "Vorlesungsfolien")), false);
  assert.equal(istAltklausur(d("Probeklausur_GWP_HWS_2026.pdf", "Dateien")), true);
});

test("Vorlesung zu einer Aufgabe finden", () => {
  const th = [
    { id: "a", titel: "Kapitel 23 – Volkswirtschaftliche Gesamtrechnung" },
    { id: "b", titel: "VL 03 (Teil 1) – Der Wettbewerbsmarkt" },
  ];
  assert.equal(vorlesungFinden("Kapitel 23 – Volkswirtschaftliche Gesamtrechnung", th), "a");
  assert.equal(vorlesungFinden("Kapitel 23", th), "a");
  assert.equal(vorlesungFinden("VL 03 (Teil 1)", th), "b");
  assert.equal(vorlesungFinden("Wettbewerbsmarkt", th), "b");
  assert.equal(vorlesungFinden("Geldpolitik", th), undefined);
});
