import { test } from "node:test";
import assert from "node:assert/strict";
import { ausschnittMarke, ausschnittSeiten, altklausurTermine, altklausurTitel, istAltklausur, istUebungsTitel, uebungsNr, uebungsTermine, vorlesungFinden } from "../src/lib/altklausur.ts";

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

test("Literatur aus „nicht klausurrelevant“ ist keine Altklausur", () => {
  const ordner = "Dateien/Vorlesungsfolien/Teil 1 (Mikro, Donges)/Zusatzmaterial (Literatur usw. - nicht klausurrelevant)";
  assert.equal(istAltklausur(d("zu Kapitel 8 (Informationsasymmetrie)_ Akerlof (1970) The Market for Lemons.pdf", ordner)), false);
  assert.equal(istAltklausur(d("zu Kapitel 2 (Handelseffekte)_ Autor et al. (2016)_ The China Shock.pdf", ordner)), false);
  assert.equal(istAltklausur(d("Klausur_GVWL_2024_T2.pdf", "Dateien/Alte Klausuren")), true);
});

test("Übungsblätter nach Nummer gruppieren, Lösung ist Partner", () => {
  assert.equal(uebungsNr("GVWL Uebungsblatt 06 (Update_ 18.10.).pdf"), 6);
  assert.equal(uebungsNr("GVWL_HWS26_Uebungsblatt12.pdf"), 12);
  assert.equal(uebungsNr("GVWL Uebungen - Wochenplan.pdf"), null);
  assert.equal(uebungsNr("GVWL Vorlesung 06 (Teil 1) (Update_ 05.10.).pdf"), null);
  const t = uebungsTermine([
    d("GVWL_HWS26_Uebungsblatt10.pdf", "Dateien/Uebungen"),
    d("GVWL Uebungsblatt 02.pdf", "Dateien/Uebungen"),
    d("GVWL Uebungen - Wochenplan.pdf", "Dateien/Uebungen"),
    d("Ana26Uebung1Loesungen.pdf", "Dateien/Übungen"),
    d("Ana26Uebung1.pdf", "Dateien/Übungen"),
    d("Klausur_GVWL_2024_T2.pdf", "Dateien/Alte Klausuren"),
  ]);
  assert.deepEqual(
    t.map((x) => [x.titel, x.haupt.dateiname, x.partner.map((p) => p.dateiname)]),
    [
      ["Übungsblatt 01", "Ana26Uebung1.pdf", ["Ana26Uebung1Loesungen.pdf"]],
      ["Übungsblatt 02", "GVWL Uebungsblatt 02.pdf", []],
      ["Übungsblatt 10", "GVWL_HWS26_Uebungsblatt10.pdf", []],
    ],
  );
  assert.equal(istUebungsTitel("Übungsblatt 03"), true);
  assert.equal(istUebungsTitel("Altklausur 2019 T1"), false);
  assert.equal(istUebungsTitel("Übung 04 – Curriculare Bedingungen"), false);
});

test("QM: Ordner „Zusatzmaterial & Altklausuren“ enthält echte Altklausuren", async () => {
  const { istAltklausur } = await import("../src/lib/altklausur.ts");
  assert.equal(istAltklausur({ ordner: "Dateien/Zusatzmaterial & Altklausuren/Altklausuren", dateiname: "Klausur_QM_2024_T1.pdf" }), true);
  assert.equal(istAltklausur({ ordner: "Zusatzmaterial (Literatur usw. - nicht klausurrelevant)", dateiname: "Klausur_Text.pdf" }), false);
  assert.equal(istAltklausur({ ordner: "Zusatzmaterial", dateiname: "Klausurtipps.pdf" }), false);
});

test("Sammeldatei: keine eigene Klausur, Termine über Marke, Seiten ausschneiden", () => {
  assert.equal(istAltklausur(d("AlleAltenKlausurenInEinerDateiAnalysis26.pdf", "Dateien/Alte Klausuren")), false);
  assert.equal(istAltklausur(d("Analysis_Klausur_HWS2020_T1.pdf", "Dateien/Alte Klausuren")), true);
  assert.equal(ausschnittMarke("file_123#17.12.2020"), "17.12.2020");
  assert.equal(ausschnittMarke("file_123"), null);
  const seiten = ["Klausur - 17.12.2020\n1. …", "5. …", "Klausur - 17.12.2020 Lösungen", "5. …", "Klausur - 7.2.2022", "x", "Klausur - 7.2.2022 Lösung", "Klausur 27.2.2022"];
  const alle = ["17.12.2020", "7.2.2022"];
  assert.deepEqual(ausschnittSeiten(seiten, "17.12.2020", alle), { klausur: [1, 2], loesung: [3, 4] });
  // "27.2.2022" ist nicht "7.2.2022"; der letzte Abschnitt reicht bis zum Ende
  assert.deepEqual(ausschnittSeiten(seiten, "7.2.2022", alle), { klausur: [5, 6], loesung: [7, 8] });
  assert.deepEqual(ausschnittSeiten(seiten, "1.1.1999", alle), { klausur: [], loesung: [] });
});

test("QM: „Lsg“ ist die Lösung zum selben Termin", async () => {
  const { altklausurTermine, istLoesung } = await import("../src/lib/altklausur.ts");
  assert.equal(istLoesung("QM Klausur 2022_1 Lsg.pdf"), true);
  const o = "Dateien/Zusatzmaterial & Altklausuren/Altklausuren/Altklausuren";
  const t = altklausurTermine([{ id: "a", ordner: o, dateiname: "QM Klausur 2022_1.pdf" }, { id: "b", ordner: o, dateiname: "QM Klausur 2022_1 Lsg.pdf" }, { id: "c", ordner: o, dateiname: "QM Klausur 2022_2.pdf" }]);
  assert.deepEqual(t.map((x) => [x.titel, x.haupt.id, x.partner.length]), [["Altklausur 2022 (2)", "c", 0], ["Altklausur 2022 (1)", "b", 1]]);
});

test("QM: Titel mit Semester und Handout-Zuordnung", async () => {
  const { altklausurTitel } = await import("../src/lib/altklausur.ts");
  const { handoutPasst } = await import("../src/lib/lernen.ts");
  assert.equal(altklausurTitel("QM Klausur HWS17_18__1_Lsg.pdf"), "Altklausur HWS 2017/18 (1)");
  assert.equal(altklausurTitel("QM Klausur 2024_2 Lsg.pdf"), "Altklausur 2024 (2)");
  const o = "Dateien/Handouts/VL3_Handouts/VL3_Handouts";
  assert.equal(handoutPasst("Modul 3_ Vorlesung (Lernmodul).txt", { ordner: o, dateiname: "VL3 Handout.pdf" }), true);
  assert.equal(handoutPasst("Modul 3_ Vorlesung (Lernmodul).txt", { ordner: o, dateiname: "QM Übung 3.pdf" }), false);
  assert.equal(handoutPasst("Woche 3_ Übung & Tutorium (Lernmodul).txt", { ordner: o, dateiname: "QM Übung & Tutorium 3_Handout.pdf" }), true);
  assert.equal(handoutPasst("Woche 3_ Übung & Tutorium (Lernmodul).txt", { ordner: o, dateiname: "VL3 Handout.pdf" }), false);
  assert.equal(handoutPasst("Modul 1_ Vorlesung (Lernmodul).txt", { ordner: "Dateien/Handouts/VL1_Handouts/VL1_Handouts", dateiname: "QM VL1_Handout.pdf" }), true);
  assert.equal(handoutPasst("Modul 1_ Vorlesung (Lernmodul).txt", { ordner: o, dateiname: "VL3 Handout.pdf" }), false);
  assert.equal(handoutPasst("VWL_03_Folien.pdf", { ordner: o, dateiname: "VL3 Handout.pdf" }), false);
});

test("Foliensätze mit Nummer mitten im Namen erkennen", async () => {
  const { istFolienDatei } = await import("../src/lib/lernen.ts");
  const f = (dateiname: string, hat_text = true) => istFolienDatei({ dateiname, hat_text });
  assert.equal(f("GvwlHWS2026Kapitel36FiskalKomplett.pdf"), true);
  assert.equal(f("GVWL Vorlesung 12.pdf"), true);
  assert.equal(f("GVWL Vorlesung 06 - Ergaenzung zur Notation von Ableitungen .pdf"), false);
  assert.equal(f("GVWL Vorlesung 02 - Loesung und Erlaeuterungen zum Zahlenbeispiel Handelsgewinne.pdf"), false);
  assert.equal(f("zu Kapitel 8 (Informationsasymmetrie)_ Akerlof (1970) The Market for Lemons.pdf"), false);
  assert.equal(f("GVWL Uebungsblatt 03.pdf"), false);
  assert.equal(f("GvwlHWS2026Kapitel36FiskalKomplett.pdf", false), false);
});

test("CoTutor-Material zählt als Altklausur-Quelle und wird beim Aufräumen nicht entfernt", async () => {
  const { istCotutor, istAltklausur } = await import("../src/lib/altklausur.ts");
  assert.ok(istCotutor({ ilias_id: "cotutor:wdh:11", ordner: "CoTutor" }));
  assert.ok(istCotutor({ ilias_id: "cotutor:dialog:16" }));
  assert.ok(!istCotutor({ ilias_id: "12345", ordner: "Vorlesung" }));
  // als Datei ist es keine Klausur – genau deshalb braucht das Aufräumen die Ausnahme
  assert.ok(!istAltklausur({ ordner: "CoTutor", dateiname: "CoTutor – Expertise.txt" }));
});

test("Folien „Fragen zur Klausur“ sind keine Altklausur, sondern eine Vorlesung", async () => {
  const { istAltklausur, istKlausurFragenFolie, klausurFragenTitel } = await import("../src/lib/altklausur.ts");
  const d = "file_1840386_1796942863703_GWP_HWS_2026_12_Fragen_zur_Klausur.pdf";
  assert.equal(istKlausurFragenFolie(d), true);
  assert.equal(istAltklausur({ ordner: "Vorlesung", dateiname: d }), false);
  assert.equal(klausurFragenTitel(d), "GWP 12 Fragen zur Klausur");
  assert.equal(istAltklausur({ ordner: "Übung", dateiname: "Probeklausur_GWP_HWS_2026.pdf" }), true);
});
