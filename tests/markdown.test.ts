import { test } from "node:test";
import assert from "node:assert/strict";
import { abschnitte, markdown, textHtml } from "../src/lib/markdown.ts";
import { findeStelle } from "../src/lib/stelle.ts";

test("Formeln werden gesetzt, Geldbeträge bleiben Text", () => {
  assert.match(textHtml("Mittelwert $\\bar{x} = \\frac{1}{n}$"), /katex/);
  assert.doesNotMatch(textHtml("kostet 10 $ und 20 $"), /katex/);
  assert.match(markdown("$$a^2 + b^2 = c^2$$\n\nText"), /katex-display/);
});

test("Kästen und Überschriften-Anker", () => {
  const h = markdown("> **Klausurfokus:** x\n\n## Angebot und Nachfrage\n\n⚠ Nicht verwechseln\n\n**Definition:** y");
  assert.match(h, /kasten-fokus/);
  assert.match(h, /id="angebot-und-nachfrage"/);
  assert.match(h, /kasten-warnung/);
  assert.match(h, /kasten-definition/);
  assert.equal(abschnitte("## Angebot und Nachfrage\ntext")[0].id, "angebot-und-nachfrage");
});

test("Wo steht das? findet den passenden Abschnitt", () => {
  const z = "# T\n## Preiselastizität\nDie Preiselastizität der Nachfrage misst …\n## Monopol\nGrenzerlös gleich Grenzkosten bestimmt die Menge im Monopol.\n## Das Wichtigste in 5 Punkten\nPreiselastizität Monopol";
  assert.equal(findeStelle(z, "Wie bestimmt ein Monopolist seine Menge?", "Grenzerlös = Grenzkosten")?.titel, "Monopol");
  assert.equal(findeStelle(z, "x", "", "Preiselastizität")?.titel, "Preiselastizität");
});
