import { test } from "node:test";
import assert from "node:assert/strict";
import { ausschnitt, fundstellen, fundwort, hervorheben, klartext, passt, woerter } from "../src/lib/fachSuche.ts";

test("Fach-Suche: alle Wörter, ohne Groß/Klein und Umlaute", () => {
  const w = woerter("  Elastizitat  MITTELPUNKT ");
  assert.deepEqual(w, ["elastizitat", "mittelpunkt"]);
  assert.ok(passt("Die Preiselastizität nach der Mittelpunktmethode", w));
  assert.ok(!passt("Die Preiselastizität", w));
  assert.deepEqual(woerter("a"), []); // zu kurz
  assert.equal(fundstellen("Elastizität, elastisch, ELASTIZITÄT", woerter("elastizität")), 2);
});

test("Fach-Suche: Ausschnitt mit Hervorhebung, HTML-sicher", () => {
  const w = woerter("phillips");
  const text = "## Kurzfristige **Phillips**-Kurve\n\nDer $\\pi$-Zusammenhang <b>und</b> mehr " + "Füllwort ".repeat(60) + "Ende";
  const a = ausschnitt(text, w, 80);
  assert.ok(a.includes("<mark>Phillips</mark>"));
  assert.ok(!a.includes("**") && !a.includes("##") && !a.includes("<b>"));
  assert.ok(a.endsWith(" …"));
  assert.equal(hervorheben("a < b und Über", woerter("uber")), "a &lt; b und <mark>Über</mark>");
  assert.equal(fundwort("Die Über-Rendite", woerter("uber")), "Über");
  assert.equal(klartext("[Link](http://x) `code` $$x^2$$ \\frac{a}{b}"), "Link code x^2 ab");
  // Wort nur im Titel: Ausschnitt startet vorne
  assert.ok(ausschnitt("Anfang des Textes " + "x ".repeat(200), woerter("titelwort"), 40).startsWith("Anfang"));
});
