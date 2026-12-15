import { test } from "node:test";
import assert from "node:assert/strict";
import {
  afbText,
  vorlesungsNummer,
  OHNE,
  alleWaehlen,
  frageTyp,
  gefiltert,
  kapitelGruppen,
  kapitelText,
  keineWaehlen,
  kurzText,
  kursFragen,
  leereAuswahl,
  materialVon,
  nachAntwort,
  nur,
  runde,
  schalte,
  schwaechenAuswahl,
  treffer,
  vorhanden,
  zaehlen,
  zustand,
  type KursFrage,
  type StatusZeile,
} from "../src/lib/kursUeben.ts";

// ---------- Testfach: 13 Vorlesungen in 3 Kapiteln, eine Altklausur, CoTutor ----------
const vl = (n: number) => `vl${n}`;
const themen = [
  ...Array.from({ length: 13 }, (_, i) => ({
    id: vl(i + 1),
    titel: `VL ${String(i + 1).padStart(2, "0")} – Thema ${i + 1}`,
    art: "vorlesung",
    course_id: "k",
    // je Vorlesung: AFB 1 MC, AFB 2 MC, AFB 3 MC, AFB 1 offen
    katalog: [
      { frage: "a", antwort: "x", afb: 1, optionen: [{}, {}] },
      { frage: "b", antwort: "x", afb: 2, optionen: [{}, {}] },
      { frage: "c", antwort: "x", afb: 3, optionen: [{}, {}] },
      { frage: "d", antwort: "Erklärung", afb: 1 },
    ],
  })),
  {
    id: "ak",
    titel: "Altklausur 2024",
    art: "altklausur",
    course_id: "k",
    katalog: [
      { frage: "1", antwort: "12,5", afb: 2, stelle_thema: vl(12) }, // Rechenaufgabe zu VL 12
      { frage: "2", antwort: "x", afb: 1, optionen: [{}, {}], vorlesung: "Vorlesung 2" }, // nur über die Nummer zugeordnet
      { frage: "3", antwort: "x", afb: 1, optionen: [{}, {}] }, // ohne Zuordnung
    ],
  },
  { id: "ct", titel: "CoTutor · Kapitel 4", art: "altklausur", course_id: "k", katalog: [{ frage: "c1", antwort: "x", afb: 1, optionen: [{}, {}], stelle_thema: vl(4) }] },
];
const kapitel = [
  { nr: 1, titel: "Grundlagen", themen: [vl(1), vl(2), vl(3)] },
  { nr: 2, titel: "Märkte", themen: [vl(4), vl(5), vl(6)] },
  { nr: 3, titel: "Makro", themen: [vl(7), vl(8), vl(9), vl(10), vl(11)] }, // 12 und 13 ohne Kapitel
];

// Lernstand: in jeder Vorlesung Frage 0 nicht gewusst, Frage 1 gewusst, Frage 2 teilweise, Frage 3 neu
const status: StatusZeile[] = themen.flatMap((t) =>
  t.katalog.map((_, nr) => {
    const letzte = t.art === "altklausur" ? (nr === 1 ? "falsch" : null) : (["falsch", "richtig", "teilweise", null] as const)[nr];
    return { thema_id: t.id, nr, faellig: letzte === "falsch", neu: letzte === null, faellig_am: letzte === null ? Infinity : 1000 - nr, klausur: 5000, letzte };
  }),
);
const fragen = kursFragen(themen, status);
const alleVls = themen.filter((t) => t.art !== "altklausur").map((t) => t.id);
const gruppen = kapitelGruppen(kapitel, alleVls, vorhanden(fragen).vorlesung);
const imKapitel = (nr: number) => gruppen.find((g) => g.nr === nr)!.vorlesungen;

test("Aufbau: Vorlesung, Material, Typ und Lernstand je Frage", () => {
  assert.equal(fragen.length, 13 * 4 + 3 + 1);
  const ak = fragen.filter((f) => themen[f.t].id === "ak").sort((a, b) => a.nr - b.nr);
  assert.deepEqual(ak.map((f) => [f.v, f.m, f.typ]), [[vl(12), "altklausur", "rechnen"], [vl(2), "altklausur", "mc"], [OHNE, "altklausur", "mc"]]);
  const ct = fragen.find((f) => themen[f.t].id === "ct")!;
  assert.deepEqual([ct.v, ct.m], [vl(4), "cotutor"]);
  assert.equal(fragen.find((f) => themen[f.t].id === vl(1) && f.nr === 2)!.s, "teilweise");
});

test("Reihenfolge: fällige zuerst, dann neue, dann der Rest", () => {
  const r = runde(fragen, leereAuswahl(), false);
  const g = r.map((f) => f.g);
  assert.deepEqual(g, [...g].sort((a, b) => a - b));
  assert.equal(r[0].s, "falsch");
  // gemischt bleibt die Grundordnung erhalten
  const m = runde(fragen, leereAuswahl(), true, mulberry(7)).map((f) => f.g);
  assert.deepEqual(m, [...m].sort((a, b) => a - b));
});

test("Kapitel 1 und 2 plus Vorlesung 12, AFB I und II, nur Multiple Choice, nur nicht gewusst", () => {
  let a = leereAuswahl();
  const vorlesungen = [...vorhanden(fragen).vorlesung];
  a = nur(a, "vorlesung", [...imKapitel(1), ...imKapitel(2)], vorlesungen);
  a = schalte(a, "vorlesung", [vl(12)], true);
  a = schalte(a, "afb", ["3"], false);
  a = nur(a, "typ", ["mc"], ["mc", "offen", "rechnen"]);
  a = nur(a, "stand", ["falsch"], ["neu", "falsch", "teilweise", "richtig"]);
  const r = treffer(fragen, a);
  // je Vorlesung 1–6 und 12: Frage 0 (AFB I, MC, nicht gewusst); dazu Altklausur-Frage 2 (VL 02, MC, nicht gewusst)
  const ids = r.map((f) => `${themen[f.t].id}#${f.nr}`).sort();
  assert.deepEqual(ids, ["ak#1", ...[1, 2, 3, 4, 5, 6, 12].map((n) => `${vl(n)}#0`)].sort());
  const z = zaehlen(fragen, a);
  assert.equal(z.gesamt, r.length);
  // AFB-Zahlen gelten bei der übrigen Auswahl: AFB III bringt nichts (alle AFB-III-Fragen sind teilweise gewusst)
  assert.equal(z.je.afb.get("3") ?? 0, 0);
  // Lernstand „gewusst“ brächte je Vorlesung Frage 1 (AFB II, MC): 7 Vorlesungen
  assert.equal(z.je.stand.get("richtig"), 7);
  // Vorlesung 13 ist abgewählt, brächte aber 1 Frage
  assert.equal(z.je.vorlesung.get(vl(13)), 1);
  assert.equal(kapitelText(gruppen, a.vorlesung), "1, 2, ohne (teilw.)");
  assert.ok(gefiltert(a, "afb", ["1", "2", "3"]));
  assert.ok(!gefiltert(a, "material", ["vorlesung", "altklausur", "cotutor"]));
});

test("Kapitel teilweise gewählt", () => {
  const a = schalte(leereAuswahl(), "vorlesung", [vl(2)], false);
  assert.equal(zustand(imKapitel(1), a.vorlesung), "teilweise");
  assert.equal(zustand(imKapitel(2), a.vorlesung), "an");
  assert.equal(kapitelText(gruppen, a.vorlesung), "1 (teilw.), 2, 3, ohne");
  // Kapitel wieder anwählen schaltet alle seine Vorlesungen
  const b = schalte(a, "vorlesung", imKapitel(1), true);
  assert.equal(zustand(imKapitel(1), b.vorlesung), "an");
  const c = schalte(b, "vorlesung", imKapitel(3), false);
  assert.equal(zustand(imKapitel(3), c.vorlesung), "aus");
  assert.equal(treffer(fragen, c).some((f) => imKapitel(3).includes(f.v)), false);
});

test("Fragen ohne Zuordnung: eigener Eintrag „Ohne Vorlesung“ in der Gruppe „Ohne Kapitel“", () => {
  const ohne = gruppen.find((g) => g.nr === null)!;
  assert.deepEqual(ohne.vorlesungen, [vl(12), vl(13), OHNE]);
  const a = nur(leereAuswahl(), "vorlesung", [OHNE], [...vorhanden(fragen).vorlesung]);
  assert.deepEqual(treffer(fragen, a).map((f) => `${themen[f.t].id}#${f.nr}`), ["ak#2"]);
});

test("Leere Auswahl: keine Frage, Zahlen zeigen, was ein Eintrag brächte", () => {
  const a = keineWaehlen(leereAuswahl(), "typ", ["mc", "offen", "rechnen"]);
  assert.equal(treffer(fragen, a).length, 0);
  const z = zaehlen(fragen, a);
  assert.equal(z.gesamt, 0);
  assert.equal(z.je.typ.get("rechnen"), 1);
  assert.equal(z.je.typ.get("offen"), 13);
  assert.equal(z.je.afb.size, 0);
  assert.equal(treffer(fragen, alleWaehlen(a, "typ")).length, fragen.length);
});

test("Schwächen üben: nicht und teilweise gewusst", () => {
  const r = treffer(fragen, schwaechenAuswahl());
  assert.ok(r.length > 0);
  assert.ok(r.every((f) => f.s === "falsch" || f.s === "teilweise"));
});

test("Zählung stimmt mit Filtern überein (zufällige Auswahl)", () => {
  const zufall = mulberry(3);
  const v = vorhanden(fragen);
  for (let i = 0; i < 50; i++) {
    let a = leereAuswahl();
    for (const d of ["vorlesung", "material", "afb", "typ", "stand"] as const) for (const w of v[d]) if (zufall() < 0.3) a = schalte(a, d, [w], false);
    const z = zaehlen(fragen, a);
    assert.equal(z.gesamt, treffer(fragen, a).length);
    for (const d of ["afb", "stand"] as const)
      for (const w of v[d]) assert.equal(z.je[d].get(w) ?? 0, treffer(fragen, schalte(a, d, [w], true)).filter((f) => String(d === "afb" ? f.afb : f.s) === w).length);
  }
});

test("Nach einer Antwort: nicht gewusst wird fällig, gewusst kommt in den Rest", () => {
  const f = fragen.find((x) => x.s === "neu")!;
  assert.deepEqual([nachAntwort(f, "falsch", 99).g, nachAntwort(f, "falsch", 99).s], [0, "falsch"]);
  assert.equal(nachAntwort(f, "richtig", 99).g, 2);
});

test("Fragetyp und Material", () => {
  assert.equal(frageTyp({ optionen: [1, 2] }), "mc");
  assert.equal(frageTyp({ schritte: ["a"] }), "rechnen");
  assert.equal(frageTyp({ antwort: "1.250 €" }), "rechnen");
  assert.equal(frageTyp({ antwort: "Weil die Nachfrage steigt, 2 Gründe" }), "offen");
  assert.equal(materialVon({ titel: "Übungsblatt 03", art: "altklausur" }), "uebung");
  assert.equal(materialVon({ titel: "CoTutor-Lerndialog · Motivation", art: "altklausur" }), "cotutor");
  assert.equal(materialVon({ titel: "GVWL Übung 02", art: "vorlesung" }), "uebung");
  assert.equal(materialVon({ titel: "VL 03 – Lernen", art: "vorlesung" }), "vorlesung");
});

test("Kurztext der Dropdowns", () => {
  const name = (w: string) => w.toUpperCase();
  assert.equal(kurzText(["a", "b"], ["a", "b"], name), "Alle");
  assert.equal(kurzText([], ["a", "b"], name), "Keine");
  assert.equal(kurzText(["a", "b", "c", "d"], ["a", "b", "c", "d", "e"], name), "A, B +2");
});

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type _K = KursFrage;

test("Knopftexte: AFB ohne Doppelung, Vorlesungsnummer auch bei aufgeräumten Titeln", () => {
  const werte = ["1", "2", "3"];
  assert.equal(afbText(werte, new Set(["3"])), "I, II");
  assert.equal(afbText(werte, new Set()), "Alle");
  assert.equal(afbText(werte, new Set(["1", "2"])), "III");
  assert.equal(vorlesungsNummer("VL 01 – Einführung in die Bildungspsychologie"), "VL 01");
  assert.equal(vorlesungsNummer("VL 4"), "VL 04");
  assert.equal(vorlesungsNummer("Vorlesung 07 Motivation"), "VL 07");
});
