import { test } from "node:test";
import assert from "node:assert/strict";
import { kartei, kartenStatus, pruefeEigene, pruefeKiKarten, stapel } from "../src/lib/karteikarten.ts";

const jetzt = Date.parse("2026-12-03T12:00:00");
const k = (schluessel: string, klausur = Infinity) => ({ schluessel, klausur });
const a = (schluessel: string, bewertung: string, created_at: string) => ({ schluessel, bewertung, created_at });

test("Lernkartei: nochmal = heute fällig, gewusst wandert ein Fach weiter", () => {
  const s = kartenStatus(
    [k("a"), k("b"), k("c"), k("d")],
    [
      a("a", "falsch", "2026-12-03T10:00:00"),
      a("b", "richtig", "2026-12-02T10:00:00"), // Fach 2, nach 1 Tag fällig → heute
      a("c", "richtig", "2026-11-30T10:00:00"),
      a("c", "richtig", "2026-12-02T10:00:00"), // Fach 3, 3 Tage → erst 05.12.
    ],
    jetzt,
  );
  const m = new Map(s.map((x) => [x.schluessel, x]));
  assert.equal(m.get("a")!.faellig, true);
  assert.equal(m.get("a")!.fach, 1);
  assert.equal(m.get("b")!.faellig, true);
  assert.equal(m.get("b")!.fach, 2);
  assert.equal(m.get("c")!.faellig, false);
  assert.equal(m.get("c")!.fach, 3);
  assert.equal(m.get("d")!.neu, true);
  assert.deepEqual(kartei(s), [1, 1, 1, 1, 0, 0, 0]);
});

test("Vor der Klausur kürzere Abstände", () => {
  const klausur = Date.parse("2026-12-06T10:00:00");
  const s = kartenStatus([k("x", klausur)], [1, 2, 3, 4, 5].map((i) => a("x", "richtig", `2026-11-2${i}T10:00:00`)).concat(a("x", "richtig", "2026-12-02T10:00:00")), jetzt);
  // 30 Tage wären dran, aber höchstens die Hälfte der Restzeit (4 Tage → 2)
  assert.equal(s[0].faellig_am, new Date("2026-12-04T00:00:00").getTime());
});

test("Stapel: fällig zuerst (nächste Klausur), dann neue; Modus neu/alle", () => {
  const s = kartenStatus([k("neu1", 2), k("alt", 5), k("neu2", 1), k("frueh", 1)], [a("alt", "falsch", "2026-12-03T09:00:00"), a("frueh", "falsch", "2026-12-03T09:00:00")], jetzt);
  assert.deepEqual(stapel(s, "faellig", 10), ["frueh", "alt", "neu2", "neu1"]);
  assert.deepEqual(stapel(s, "neu", 10), ["neu2", "neu1"]);
  assert.equal(stapel(s, "alle", 3).length, 3);
  assert.deepEqual(stapel(s, "faellig", 1), ["frueh"]);
});

test("KI-Karten prüfen: leere und doppelte fallen raus", () => {
  const r = pruefeKiKarten([{ vorne: " A? ", hinten: "1" }, { vorne: "a?", hinten: "2" }, { vorne: "", hinten: "x" }, { vorne: "B?", hinten: "y" }, null]);
  assert.deepEqual(r, [{ vorne: "A?", hinten: "1" }, { vorne: "B?", hinten: "y" }]);
  assert.throws(() => pruefeKiKarten({}));
  assert.throws(() => pruefeKiKarten([{ vorne: "x" }]));
});

test("Eigene Karten prüfen", () => {
  assert.deepEqual(pruefeEigene(" Frage ", " Antwort "), { vorne: "Frage", hinten: "Antwort" });
  assert.ok("fehler" in pruefeEigene("", "x"));
  assert.ok("fehler" in pruefeEigene("x".repeat(2001), "y"));
});
