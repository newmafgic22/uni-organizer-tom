import { test } from "node:test";
import assert from "node:assert/strict";
import {
  START_FAUSTREGELN,
  abgleichen,
  altHaeufigkeit,
  faustregeln,
  kalibrieren,
  kalibrierteBereitschaft,
  materialAus,
  themenGewicht,
  woerter,
} from "../src/lib/kalibrierung.ts";
import { ECHTE_KLAUSUREN } from "../src/lib/echteKlausuren.ts";
import { erledigtStatus } from "../src/lib/erledigt.ts";
import { sitzung, type Status } from "../src/lib/wiederholen.ts";
import { probeAuswahl } from "../src/lib/probeklausur.ts";

test("Wörter: ohne Füllwörter und Zahlen, Grundform, Komposita-Anfang", () => {
  const w = woerter("Welche Aussage zur Preiselastizität der Nachfragekurven ist richtig? 120 Euro");
  assert.ok(w.includes("preiselastizitaet"));
  assert.ok(w.includes("nachfragekurv") || w.includes("nachfragekur"));
  assert.ok(w.includes("nachfra…"));
  assert.ok(!w.includes("welche") && !w.includes("120") && !w.includes("richtig"));
});

const material = materialAus(
  [
    {
      titel: "Altklausur 2024 T1",
      art: "altklausur",
      katalog: [
        { frage: "Im Cournot-Duopol mit Grenzkosten 10 und 20 und Nachfrage P = 100 − Q: welche Menge produziert Firma A?", antwort: "30", quelle: "Rechenaufgabe 1", vorlesung: "VL Oligopol" },
        { frage: "Welche Aussage zu Kollektivgütern ist richtig?", antwort: "x", optionen: [{ text: "Trittbrettfahrer führen zu Unterversorgung" }], vorlesung: "VL Güter" },
      ],
    },
    { titel: "Altklausur 2019 T2", art: "altklausur", katalog: [{ frage: "Was misst der Verbraucherpreisindex?", antwort: "Preisniveau", optionen: [{ text: "Warenkorb" }], vorlesung: "VL Preise" }] },
    { titel: "VL Oligopol", art: "vorlesung", katalog: [{ frage: "Was ist ein Cournot-Nash-Gleichgewicht im Duopol?", antwort: "…" }], karten: [{ vorne: "Kartell", hinten: "Absprache" }] },
    { titel: "VL Güter", art: "vorlesung", katalog: [{ frage: "Was unterscheidet Klubgüter von Kollektivgütern?", antwort: "…" }] },
    { titel: "VL Preise", art: "vorlesung", katalog: [] },
  ],
  [{ titel: "Probeklausur 1", aufgaben: [{ f: "Berechne den Gewinn eines Monopolisten mit Kosten K = 2Q.", z: 5 }] }],
);

test("Material: Quellen, Aufgabentyp und Vorlesung werden erkannt", () => {
  assert.deepEqual(
    material.map((m) => [m.quelle, m.typ, m.vorlesung ?? null]),
    [
      ["altklausur", "rechnen", "VL Oligopol"],
      ["altklausur", "mc", "VL Güter"],
      ["altklausur", "mc", "VL Preise"],
      ["frage", "offen", "VL Oligopol"],
      ["karte", "offen", "VL Oligopol"],
      ["frage", "offen", "VL Güter"],
      ["probeklausur", "rechnen", null],
    ],
  );
  assert.equal(material[0].jahr, 2024);
});

test("Abgleich: ähnliche Aufgaben werden gefunden, Fremdes nicht", () => {
  const a = abgleichen(
    [
      { id: "1", text: "Cournot-Duopol: Firma A hat Grenzkosten 10, Firma B 20, Nachfrage P = 120 − Q. Welche Menge produziert A?", typ: "rechnen", thema: "Oligopol" },
      { id: "2", text: "Reine Kollektivgüter werden wegen Trittbrettfahrern zu wenig bereitgestellt.", typ: "mc", thema: "Güter", vorlesung: "VL Güter" },
      { id: "3", text: "Wie hoch ist die Erwerbslosenquote nach ILO?", typ: "rechnen", thema: "Arbeitsmarkt", vorlesung: "VL Arbeitsmarkt" },
    ],
    material,
  );
  assert.equal(a[0].stufe, "sehr");
  assert.equal(a[0].beste.altklausur?.herkunft, "Altklausur 2024 T1");
  assert.equal(a[0].vorlesung, "VL Oligopol"); // geschätzt über die ähnlichsten Fragen
  assert.equal(a[0].typGeuebt, true);
  assert.notEqual(a[1].stufe, "fehlt");
  assert.equal(a[1].beste.altklausur?.herkunft, "Altklausur 2024 T1");
  assert.equal(a[2].stufe, "fehlt"); // Vorlesung gibt es im Material nicht, nichts Ähnliches
  assert.equal(a[2].vorlesung, null);
});

test("Kalibrierung: Kennzahlen und Themen erwartet gegen echt", () => {
  const k = kalibrieren(
    "Test",
    "Klausur",
    [
      { id: "1", text: "Cournot-Duopol Grenzkosten Firma Menge", typ: "rechnen", thema: "Oligopol", vorlesung: "VL Oligopol" },
      { id: "2", text: "Kollektivgüter Trittbrettfahrer Unterversorgung", typ: "mc", thema: "Güter", vorlesung: "VL Güter" },
    ],
    material,
  );
  assert.equal(k.aufgaben, 2);
  assert.equal(k.themenTreffer, 1);
  assert.equal(k.altThemen, 1);
  assert.equal(k.rechnenEcht, 0.5);
  assert.equal(k.rechnenProbe, 1);
  const zeile = (v: string) => k.themen.find((t) => t.vorlesung === v)!;
  assert.deepEqual([zeile("VL Oligopol").echt, zeile("VL Güter").echt, zeile("VL Preise").echt], [1, 1, 0]);
  // erwartet: je 1 von 3 Altklausur-Aufgaben, auf 2 Aufgaben umgerechnet
  assert.equal(zeile("VL Preise").erwartet, 0.7);
  assert.ok(k.themenPassung > 0.6 && k.themenPassung < 0.7);
  assert.equal(k.besteAltklausuren[0].herkunft, "Altklausur 2024 T1");
});

test("GVWL 2026: jede Aufgabe hat eine Vorlesung, Faustregeln aus Kalibrierungen", () => {
  const g = ECHTE_KLAUSUREN.find((k) => k.fach === "GVWL")!;
  assert.equal(g.aufgaben.length, 30);
  assert.ok(g.aufgaben.every((a) => a.vorlesung && a.text.length > 20));
  assert.deepEqual(faustregeln([]), START_FAUSTREGELN);
  const k = kalibrieren("Test", "K", [{ id: "1", text: "Cournot Duopol Grenzkosten", typ: "rechnen", thema: "x", vorlesung: "VL Oligopol" }], material);
  const r = faustregeln([k, k], [10, 0]);
  assert.equal(r.basis, 2);
  assert.equal(r.probeUeberschaetzung, 5);
  assert.equal(r.altAufgaben, k.jeQuelle.altklausur);
});

test("Gewichte: häufige Altklausur-Themen öfter, Altklausuren mehr, Grenzen 0,5 bis 2,5", () => {
  const h = altHaeufigkeit([
    { art: "altklausur", katalog: [{ stelle_thema: "a" }, { stelle_thema: "a" }, { stelle_thema: "a" }, { stelle_thema: "b" }] },
    { art: "vorlesung", katalog: [{ stelle_thema: "b" }] },
  ]);
  assert.deepEqual([...h], [["a", 3], ["b", 1]]);
  const regeln = { themenPassung: 0.8, altAufgaben: 0.6 };
  const hv = new Map([["a", 3], ["b", 1], ["c", 0]]);
  assert.equal(themenGewicht({ id: "a" }, hv, regeln), 2); // 3 / Ø 1,33 = 2,25 → 1 + 0,8 · 1,25
  assert.equal(themenGewicht({ id: "c" }, hv, regeln), 0.5); // kam nie dran, aber nicht 0
  assert.equal(themenGewicht({ id: "x", art: "altklausur" }, hv, regeln), 1.6);
  assert.equal(themenGewicht({ id: "a" }, new Map(), regeln), 1);
  assert.equal(themenGewicht({ id: "a" }, new Map([["a", 100], ["b", 0], ["c", 0], ["d", 0]]), { themenPassung: 1, altAufgaben: 0 }), 2.5);
});

test("CoTutor: nur Wiederholmodus zählt für die Häufigkeit, Varianten zusammen einmal", () => {
  const h = altHaeufigkeit([
    {
      art: "altklausur",
      katalog: [
        { stelle_thema: "a", quelle: "CoTutor · Gedächtnis (Variante 1/2)" },
        { stelle_thema: "a", quelle: "CoTutor · Gedächtnis (Variante 2/2)" },
        { stelle_thema: "b", quelle: "CoTutor · Intelligenz" },
        { stelle_thema: "c", quelle: "CoTutor-Lerndialog · Unterricht · Seite 3" },
        { stelle_thema: "c", quelle: "Klausur 2023, Aufgabe 2 (Variante 1/3)" },
      ],
    },
  ]);
  assert.deepEqual([...h], [["a", 1], ["b", 1], ["c", 1]]);
});

test("Prognose nach Erfahrung: nicht abgedeckter Teil zählt halb", () => {
  assert.equal(kalibrierteBereitschaft(80, { abdeckung: 1 }), 80);
  assert.equal(kalibrierteBereitschaft(80, { abdeckung: 0.9 }), 76);
});

test("Wiederholen: neue Fragen aus klausurnahen Themen zuerst (bei gleicher Klausur)", () => {
  const s = (thema_id: string, klausur = 1): Status => ({ thema_id, nr: 0, faellig: false, neu: true, faellig_am: 0, serie: 0, klausur, letzte: null });
  const r = sitzung([s("a"), s("b"), s("c", 0)], true, 10, new Map([["b", 2]]));
  assert.deepEqual(r.map((x) => x.thema_id), ["c", "b", "a"]);
});

test("Probeklausur: Gewicht 2 bekommt doppelt so viele Fragen", () => {
  const themen = ["a", "b"].map((id) => ({ id, titel: id, katalog: Array.from({ length: 20 }, (_, i) => ({ frage: `${id}${i}`, antwort: "", afb: 1 as const })) }));
  let x = 0;
  const zufall = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
  const r = probeAuswahl(themen, "", 12, zufall, new Map([["a", 2]]));
  const n = (id: string) => r.karten.filter((k) => k.themaId === id).length;
  assert.deepEqual([n("a"), n("b")], [8, 4]);
});

test("Erledigt: nach dem Klausurtermin automatisch, Nachklausur hält aktiv, von Hand umschaltbar", () => {
  const gvwl = { id: "k1", name: "Grundlagen der Volkswirtschaftslehre [V] (HWS 2026)" };
  const jetzt = Date.parse("2026-12-14T19:00:00Z");
  const termin = { titel: "Grundlagen der Volkswirtschaftslehre", beginn: "2026-12-12T08:00:00Z", ende: "2026-12-12T10:00:00Z" };
  assert.deepEqual(erledigtStatus(gvwl, [termin], {}, jetzt), { erledigt: true, grund: "klausur", datum: "2026-12-12T08:00:00Z" });
  // vor der Klausur aktiv
  assert.equal(erledigtStatus(gvwl, [termin], {}, Date.parse("2026-12-12T09:00:00Z")).erledigt, false);
  // Nachklausur steht an
  assert.equal(erledigtStatus(gvwl, [termin, { course_id: "k1", beginn: "2027-03-20T08:00:00Z" }], {}, jetzt).erledigt, false);
  // von Hand wieder aktiviert / erledigt
  assert.deepEqual(erledigtStatus(gvwl, [termin], { k1: "aktiv" }, jetzt), { erledigt: false, grund: "manuell", datum: "2026-12-12T08:00:00Z" });
  assert.equal(erledigtStatus({ id: "k2", name: "Analysis" }, [], { k2: "erledigt" }, jetzt).erledigt, true);
  // ohne Termin bleibt ein Fach aktiv, Finanzmathematik ist immer erledigt
  assert.equal(erledigtStatus({ id: "k3", name: "Business English" }, [termin], {}, jetzt).erledigt, false);
  assert.equal(erledigtStatus({ id: "k4", name: "Finanzmathematik CC 302" }, [], {}, jetzt).grund, "immer");
  // ohne Ende: 4 Stunden nach Beginn
  assert.equal(erledigtStatus(gvwl, [{ course_id: "k1", beginn: "2026-12-14T16:00:00Z" }], {}, jetzt).erledigt, false);
  assert.equal(erledigtStatus(gvwl, [{ course_id: "k1", beginn: "2026-12-14T14:00:00Z" }], {}, jetzt).erledigt, true);
});
