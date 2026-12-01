import { test } from "node:test";
import assert from "node:assert/strict";
import { baueVerlinker, begriffSlug, einordnen, pruefeRoh, sucheBegriffe, verlinken, type Eintrag } from "../src/lib/glossar.ts";
import { markdown, textHtml } from "../src/lib/markdown.ts";

const v = baueVerlinker([
  { slug: "nachfrage", begriff: "Nachfrage", synonyme: [] },
  { slug: "preiselastizitaet-der-nachfrage", begriff: "Preiselastizität der Nachfrage", synonyme: ["Preiselastizität"] },
  { slug: "bruttoinlandsprodukt", begriff: "Bruttoinlandsprodukt", synonyme: ["BIP"] },
  { slug: "markt", begriff: "Markt", synonyme: ["Märkte"] },
]);

test("jedes Vorkommen wird verlinkt, auch mit Endungen und kleinem Anfangsbuchstaben", () => {
  const h = markdown("Die Nachfrage steigt. Mehr Nachfragen, des Marktes, viele Märkte.");
  const l = verlinken(h, v);
  assert.equal((l.match(/data-begriff="nachfrage"/g) ?? []).length, 2);
  assert.equal((l.match(/data-begriff="markt"/g) ?? []).length, 2);
  assert.match(l, /<a href="\/lernen\/glossar\/markt" class="begriff" data-begriff="markt">Marktes<\/a>/);
});

test("längster Begriff gewinnt, keine Treffer mitten im Wort", () => {
  const l = verlinken("<p>Die Preiselastizität der Nachfrage ist hoch. Nachfragekurve und Supermarkt nicht.</p>", v);
  assert.match(l, /data-begriff="preiselastizitaet-der-nachfrage">Preiselastizität der Nachfrage</);
  assert.doesNotMatch(l, /data-begriff="nachfrage"/);
  assert.doesNotMatch(l, /data-begriff="markt"/);
});

test("Abkürzungen nur in Großbuchstaben", () => {
  const l = verlinken("<p>Das BIP wächst, bip nicht.</p>", v);
  assert.equal((l.match(/data-begriff="bruttoinlandsprodukt"/g) ?? []).length, 1);
});

test("nicht in Überschriften, Links, Formeln; nicht auf der eigenen Seite", () => {
  const h = markdown("## Nachfrage\n\nText zur Nachfrage mit $Nachfrage$ und [Nachfrage](https://x.de).");
  const l = verlinken(h, v);
  assert.match(l, /<h2 id="nachfrage">Nachfrage<\/h2>/);
  assert.equal((l.match(/data-begriff="nachfrage"/g) ?? []).length, 1);
  assert.doesNotMatch(markdown("Die Nachfrage", v, "nachfrage"), /data-begriff/);
  assert.match(textHtml("**Nachfrage** & Markt", v), /<strong><a[^>]*>Nachfrage<\/a><\/strong> &amp; <a[^>]*>Markt<\/a>/);
});

test("ohne Glossar bleibt alles wie vorher", () => {
  assert.equal(verlinken("<p>Nachfrage</p>", null), "<p>Nachfrage</p>");
  assert.equal(baueVerlinker([]), null);
});

const eintrag = (x: Partial<Eintrag>): Eintrag => ({ slug: "x", begriff: "X", synonyme: [], kurz: "k", definition: "d", faecher: [], themen: [], ...x });

test("vorhandene Begriffe bekommen das neue Fach als Tag, neue werden angelegt", () => {
  const alt = [eintrag({ id: "1", slug: "erwartung", begriff: "Erwartung", faecher: [{ fach: "Psychologie" }], themen: ["t0"] })];
  const roh = pruefeRoh([
    { begriff: "erwartung", zusatz: "In QM: Erwartungswert einer Zufallsvariable.", synonyme: ["Erwartungen"] },
    { begriff: "Standardabweichung", synonyme: ["SD", "Standardabweichung"], kurz: "Streuungsmaß: mittlere Abweichung vom Mittelwert.", definition: "Wurzel aus der Varianz, gleiche Einheit wie die Daten. **Beispiel:** ..." },
    { begriff: "Zu kurz", kurz: "x", definition: "y" },
    { begriff: "" },
  ]);
  const { neu, geaendert } = einordnen(alt, roh, "QM", ["t1"]);
  assert.equal(geaendert.length, 1);
  assert.deepEqual(geaendert[0].faecher, [{ fach: "Psychologie" }, { fach: "QM", zusatz: "In QM: Erwartungswert einer Zufallsvariable." }]);
  assert.deepEqual(geaendert[0].synonyme, ["Erwartungen"]);
  assert.deepEqual(geaendert[0].themen, ["t0", "t1"]);
  assert.equal(alt[0].faecher.length, 1, "Original bleibt unverändert");
  assert.equal(neu.length, 1);
  assert.equal(neu[0].slug, "standardabweichung");
  assert.deepEqual(neu[0].synonyme, ["SD"]);
});

test("gleicher Begriff zweimal in einer Runde wird nur einmal angelegt; Slugs eindeutig", () => {
  const r = { begriff: "Lernen", kurz: "Relativ dauerhafte Verhaltensänderung durch Erfahrung.", definition: "Ausführliche Erklärung des Begriffs mit Beispiel und mehr Text." };
  const { neu } = einordnen([eintrag({ slug: "lernen", begriff: "Lern-Strategie" })], pruefeRoh({ begriffe: [r, r] }), "Psychologie", []);
  assert.equal(neu.length, 1);
  assert.equal(neu[0].slug, "lernen-2");
  assert.equal(begriffSlug("Preiselastizität der Nachfrage"), "preiselastizitaet-der-nachfrage");
});

test("Suche: Treffer im Begriff vor Synonym vor Text", () => {
  const alle = [
    { begriff: "Kosten", synonyme: [], kurz: "Werteverzehr" },
    { begriff: "Opportunitätskosten", synonyme: [], kurz: "entgangener Nutzen" },
    { begriff: "Grenzerlös", synonyme: ["Kostenvorteil"], kurz: "x" },
    { begriff: "Gewinn", synonyme: [], kurz: "Erlös minus Kosten" },
  ];
  assert.deepEqual(sucheBegriffe(alle, "kosten").map((e) => e.begriff), ["Kosten", "Opportunitätskosten", "Grenzerlös", "Gewinn"]);
});

test("kleingeschriebene Ein-Wort-Synonyme (Adjektive) werden nicht verlinkt", () => {
  const w = baueVerlinker([{ slug: "effiziente-allokation", begriff: "Effiziente Allokation", synonyme: ["effizient", "Effizienz"] }]);
  const l = verlinken("<p>Das ist effizient. Effizienz zählt. Eine effiziente Allokation.</p>", w);
  assert.equal((l.match(/data-begriff/g) ?? []).length, 2);
});
