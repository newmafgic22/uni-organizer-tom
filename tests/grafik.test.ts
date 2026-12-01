import { test } from "node:test";
import assert from "node:assert/strict";
import { formel, grafikenIn, ohneGrafiken, pruefeGrafik, grafikSvgDatei, type Grafik } from "../src/lib/grafik.ts";
import { markdown } from "../src/lib/markdown.ts";

const markt: Grafik = {
  typ: "diagramm",
  titel: "Gleichgewicht",
  beschreibung: "Angebot und Nachfrage schneiden sich im Gleichgewicht E.",
  x: { titel: "Q", min: 0, max: 10 },
  y: { titel: "P", min: 0, max: 10 },
  kurven: [{ id: "N", f: "9 - x" }, { id: "A", f: "1 + x" }],
  punkte: [{ name: "E", schnitt: ["N", "A"], hilfslinien: true }],
  flaechen: [{ name: "KR", polygon: [[0, 9], "E", [0, "E.y"]] }],
};

test("Formeln werden ohne eval ausgewertet", () => {
  assert.equal(formel("10 - 2x")(3), 4);
  assert.equal(formel("2x^2")(3), 18);
  assert.equal(formel("-x^2")(2), -4);
  assert.equal(formel("sqrt(x) + 1")(4), 3);
  assert.ok(Math.abs(formel("e^x")(1) - Math.E) < 1e-12);
  assert.equal(formel("3(x+1)")(1), 6);
  assert.throws(() => formel("alert(1)"));
});

test("Schnittpunkt wird exakt berechnet und gezeichnet", () => {
  assert.deepEqual(pruefeGrafik(markt), []);
  const svg = grafikSvgDatei(markt);
  // E = (4 | 5): x = 52 + 4/10 * (520-52-64) = 213.6 ; y = 360-44 - 5/10*(360-30-44) = 173
  assert.match(svg, /cx="213.6" cy="173"/);
});

test("Fehler werden erkannt", () => {
  assert.ok(pruefeGrafik({ ...markt, punkte: [{ name: "E", schnitt: ["N", "X"] }] }).length);
  assert.ok(pruefeGrafik({ ...markt, kurven: [{ id: "N", f: "9 - x" }, { id: "A", f: "20 + x" }], punkte: [{ name: "E", schnitt: ["N", "A"] }] }).length);
  assert.ok(pruefeGrafik({ ...markt, beschreibung: "" }).length);
  assert.ok(pruefeGrafik({ typ: "fluss", titel: "t", beschreibung: "eine lange genug Beschreibung", knoten: [{ id: "a", text: "A", spalte: 0, zeile: 0 }, { id: "b", text: "B", spalte: 0, zeile: 0 }] }).length);
});

test("Markdown: grafik-Block wird Abbildung, kaputte Blöcke verschwinden, Text-Vergleich ignoriert Grafiken", () => {
  const md = "## Markt\n\nText.\n\n```grafik\n" + JSON.stringify(markt) + "\n```\n\nMehr.\n\n```grafik\n{kaputt\n```\n";
  const html = markdown(md);
  assert.match(html, /<figure class="grafik grafik-diagramm">/);
  assert.match(html, /data-vorlesen-block/);
  assert.equal((html.match(/<figure/g) ?? []).length, 1);
  assert.equal(grafikenIn(md).length, 1);
  assert.equal(ohneGrafiken(md), ohneGrafiken("## Markt\n\nText.\n\nMehr.\n"));
});
