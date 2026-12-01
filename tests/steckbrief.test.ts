import { test } from "node:test";
import assert from "node:assert/strict";
import { steckbriefFuer } from "../src/lib/steckbrief.ts";

test("Steckbrief passt zum richtigen Fach", () => {
  assert.equal(steckbriefFuer("Grundlagen der Volkswirtschaftslehre")?.ects, 8);
  assert.equal(steckbriefFuer("Grundlagen der Wirtschaftspädagogik")?.code, "WP1");
  assert.equal(steckbriefFuer("Bildungspsychologie")?.ects, 5);
  assert.equal(steckbriefFuer("Quantitative Methoden")?.klausurMinuten, 45);
  assert.equal(steckbriefFuer("Analysis")?.code, "CC 301");
  assert.equal(steckbriefFuer("Englisch Level 2"), null);
});

test("Portal2-Titel werden erkannt", () => {
  assert.ok(steckbriefFuer("Bildungspsychologie")!.portal2.test("VL Einführung in die Bildungspsychologie D (KL)"));
  assert.ok(steckbriefFuer("Quantitative Methoden")!.portal2.test("CC 303 Quantitative Methoden"));
  assert.ok(!steckbriefFuer("Grundlagen der Volkswirtschaftslehre")!.portal2.test("Grundlagen der Wirtschaftspädagogik"));
});

test("Arbeitsaufwand = 30 h pro ECTS", () => {
  for (const n of ["Grundlagen der Volkswirtschaftslehre", "Bildungspsychologie", "Analysis", "Quantitative Methoden", "Grundlagen der Wirtschaftspädagogik"]) {
    const s = steckbriefFuer(n)!;
    assert.equal(s.aufwandStd, s.ects * 30, n);
  }
});
