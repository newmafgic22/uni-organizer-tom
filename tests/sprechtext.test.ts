import { test } from "node:test";
import assert from "node:assert/strict";
import { inStuecke, texZuSprache, textZuSprache, ueberschriftZuSprache } from "../src/lib/sprechtext.ts";
import { markdown } from "../src/lib/markdown.ts";
import { istEnglisch, nachSprache } from "../src/lib/sprachen.ts";

test("Formeln werden ausgesprochen", () => {
  assert.equal(texZuSprache("\\frac{a}{b}"), "a durch b");
  assert.equal(texZuSprache("a^2 + b^2 = c^2"), "a Quadrat plus b Quadrat gleich c Quadrat");
  assert.equal(texZuSprache("x^{-1}"), "x hoch minus 1");
  assert.equal(texZuSprache("\\bar{x}"), "x quer");
  assert.equal(texZuSprache("\\Delta Q \\cdot P"), "Delta Q mal P");
  assert.equal(texZuSprache("\\sqrt{x_1}"), "Wurzel aus x 1");
  assert.equal(texZuSprache("\\varepsilon \\leq 0{,}5"), "Epsilon kleiner gleich 0,5");
  assert.equal(texZuSprache("\\text{Gewinn} = E - K"), "Gewinn gleich E minus K");
  assert.match(texZuSprache("\\sum_{i=1}^{n} x_i"), /^Summe i gleich 1 hoch n x i$/);
});

test("Text wird gesäubert", () => {
  assert.equal(textZuSprache("💡 Tipp: Preis ↑ → Menge ↓"), "Tipp: Preis steigt führt zu Menge sinkt");
  assert.equal(textZuSprache("z. B. Kosten bzw. Preise"), "zum Beispiel Kosten beziehungsweise Preise");
  assert.equal(textZuSprache("elastisch > 1"), "elastisch größer als 1");
  assert.equal(texZuSprache("\\frac{\\Delta Q / Q}{\\Delta P / P}"), "Delta Q durch Q, geteilt durch Delta P durch P");
  assert.equal(textZuSprache("MC-Fragen zur VWL: BIP und EZB, siehe Kap. 3"), "Multiple-Choice-Fragen zur Volkswirtschaftslehre: Bruttoinlandsprodukt und Europäische Zentralbank, siehe Kapitel 3");
  assert.equal(textZuSprache("Die OECD sagt NICHT nein"), "Die O E C D sagt NICHT nein");
  assert.equal(ueberschriftZuSprache("2.1 Angebot und Nachfrage"), "Angebot und Nachfrage");
});

test("Lange Texte in Stücke", () => {
  const lang = Array.from({ length: 12 }, (_, i) => `Das ist Satz Nummer ${i} mit ein paar Wörtern mehr.`).join(" ");
  const s = inStuecke(lang);
  assert.ok(s.length > 1);
  assert.ok(s.every((x) => x.length <= 220));
  assert.equal(s.join(" ").replace(/\s+/g, " "), lang);
  assert.deepEqual(inStuecke("Kurz."), ["Kurz."]);
  assert.deepEqual(inStuecke("  "), []);
});

test("Formeln tragen ihren TeX-Text für das Vorlesen", () => {
  assert.match(markdown("Es gilt $\\frac{a}{b}$."), /data-tex="\\frac\{a\}\{b\}"/);
  assert.match(markdown('$$x = "y"$$'), /data-tex="x = &quot;y&quot;"/);
});

test("Herkunft, Gleichheitszeichen, Schrägstrich, MC", () => {
  assert.equal(
    textZuSprache("griech. oikos = Haus, nomos = Gesetz/Regel"),
    "griechisch, oikos, ist gleich, Haus, nomos, ist gleich, Gesetz oder Regel",
  );
  assert.equal(textZuSprache("MC-Fragen"), "Multiple-Choice-Fragen");
  assert.equal(
    textZuSprache("Gewinn = Umsatz − Kosten; x = 5"),
    "Gewinn, ist gleich, Umsatz minus Kosten. x gleich 5",
  );
});

test("Englische Stellen werden erkannt", () => {
  assert.deepEqual(nachSprache("„There is no such thing as a free lunch“ heißt: Alles hat Kosten."), [
    { text: "„There is no such thing as a free lunch“", en: true },
    { text: " heißt: Alles hat Kosten.", en: false },
  ]);
  assert.equal(istEnglisch("The price of a good is determined by supply and demand."), true);
  assert.equal(istEnglisch("Das Modell von Hayek und die Rolle der EZB in der Krise."), false);
  assert.equal(istEnglisch("Opportunitätskosten, ist gleich, Wert der besten Alternative."), false);
});
