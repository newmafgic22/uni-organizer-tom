import { test } from "node:test";
import assert from "node:assert/strict";
import { alsText, bewertungsPrompt, kiAntwortLesen } from "../src/lib/bewerten.ts";

test("KI-Antwort wird gelesen, auch in Codeblock", () => {
  assert.deepEqual(kiAntwortLesen('```json\n{"bewertung":"teilweise","feedback":"Gut.","fehlt":"Punkt B"}\n```'), { bewertung: "teilweise", feedback: "Gut.", fehlt: "Punkt B" });
  assert.deepEqual(kiAntwortLesen('{"bewertung":"Richtig","feedback":"Super","fehlt":""}'), { bewertung: "richtig", feedback: "Super" });
  assert.deepEqual(kiAntwortLesen('{"bewertung":"falsch","feedback":"x","fehlt":"nichts"}'), { bewertung: "falsch", feedback: "x" });
  assert.equal(kiAntwortLesen('{"bewertung":"vielleicht"}'), null);
  assert.equal(kiAntwortLesen("kein json"), null);
});

test("Prompt enthält Frage, Lösung und Antwort als Text", () => {
  const p = bewertungsPrompt({ frage: "<p>Was ist <b>Inflation</b>?</p>", musterloesung: "Anstieg des Preisniveaus &amp; so", antwort: "Preise steigen", afb: 1, schritte: ["<p>a</p>"] });
  assert.match(p, /Was ist Inflation\?/);
  assert.match(p, /Preisniveaus & so/);
  assert.match(p, /Preise steigen/);
  assert.match(p, /1\. a/);
  assert.equal(alsText("a<br>b"), "a\nb");
});
