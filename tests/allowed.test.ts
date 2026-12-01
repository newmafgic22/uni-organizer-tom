import { test } from "node:test";
import assert from "node:assert/strict";
import { besitzerVon, istFreigegeben, istMitglied, vorname } from "../src/lib/allowed.ts";

process.env.ALLOWED_EMAILS = "tom@example.de";

test("Besitzer per ALLOWED_EMAILS, Mitglied per app_metadata", () => {
  const tom = { email: "tom@example.de", app_metadata: {}, user_metadata: {} };
  const fynn = { email: "fynn.l@example.de", app_metadata: { besitzer: "abc" }, user_metadata: {} };
  const fremd = { email: "x@example.de", app_metadata: {}, user_metadata: {} };
  assert.equal(istFreigegeben(tom), true);
  assert.equal(istFreigegeben(fynn), true);
  assert.equal(istFreigegeben(fremd), false);
  assert.equal(istMitglied(tom), false);
  assert.equal(besitzerVon(fynn), "abc");
  assert.equal(vorname(tom), "Tom");
  assert.equal(vorname(fynn), "Fynn");
  assert.equal(vorname({ ...fynn, user_metadata: { vorname: "F." } }), "F.");
});
