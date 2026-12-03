import { test } from "node:test";
import assert from "node:assert/strict";
import { bossItemSchaden, fuenfzigFuenfzig, konto, stickerVon, vorrat, type Kauf, type WettDuell } from "../src/lib/shop.ts";
import { bossStand, freischaltungen, profilBereinigen } from "../src/lib/spiel.ts";
import { lernSerie } from "../src/lib/gruppe.ts";

const kauf = (artikel: string, preis: number, x: Partial<Kauf> = {}): Kauf => ({ id: Math.random().toString(), user_id: "tom", artikel, preis, ziel: null, verbraucht_at: null, created_at: "2026-12-03", ...x });

test("Konto: Start + XP/10 + Wetten − Käufe, laufende Einsätze reserviert", () => {
  const duelle: WettDuell[] = [
    { von: "tom", gegen: "fynn", einsatz: 20, status: "fertig", gewinner: "tom" },
    { von: "fynn", gegen: "tom", einsatz: 10, status: "fertig", gewinner: "fynn" },
    { von: "tom", gegen: "fynn", einsatz: 50, status: "fertig", gewinner: null },
    { von: "tom", gegen: "fynn", einsatz: 15, status: "laeuft", gewinner: null },
    { von: "tom", gegen: "fynn", einsatz: 99, status: "abgelaufen", gewinner: null },
  ];
  const k = konto(1234, [kauf("rahmen-neon", 150), kauf("schutz", 50, { user_id: "fynn" })], duelle, "tom");
  assert.equal(k.verdient, 100 + 123);
  assert.equal(k.wetten, 10);
  assert.equal(k.ausgegeben, 150);
  assert.equal(k.reserviert, 15);
  assert.equal(k.stand, 223 + 10 - 150);
  assert.equal(k.frei, k.stand - 15);
  assert.equal(konto(0, [], duelle, "fynn").wetten, -10);
});

test("Joker-Vorrat zählt nur unverbrauchte", () => {
  const l = [kauf("joker-5050", 30), kauf("joker-5050", 30, { verbraucht_at: "x" }), kauf("joker-zeit", 30)];
  assert.equal(vorrat(l, "tom", "joker-5050"), 1);
  assert.equal(vorrat(l, "fynn", "joker-5050"), 0);
});

test("50:50 streicht die Hälfte der falschen, nie die richtige, fest je Frage", () => {
  const o = [{ richtig: false }, { richtig: true }, { richtig: false }, { richtig: false }, { richtig: false }];
  const g = fuenfzigFuenfzig(o, 3);
  assert.equal(g.length, 2);
  assert.ok(!g.includes(1));
  assert.deepEqual(fuenfzigFuenfzig(o, 3), g);
});

test("Serien-Schutz füllt einen Tag", () => {
  const m = new Map([["2026-12-01", 12], ["2026-12-02", 2], ["2026-12-03", 11]]);
  assert.equal(lernSerie(m, "2026-12-03"), 1);
  assert.equal(lernSerie(m, "2026-12-03", new Set(["2026-12-02"])), 3);
});

test("Boss-Items zählen als Extra-Treffer", () => {
  const items = bossItemSchaden([kauf("boss-meteor", 220, { ziel: "vwl" }), kauf("boss-feuerball", 100, { ziel: "vwl", user_id: "fynn" }), kauf("boss-meteor", 220, { ziel: "qm" })], "vwl");
  assert.equal(items.get("tom"), 50);
  assert.equal(items.get("fynn"), 20);
  const b = bossStand(100, ["tom", "fynn"], new Map([["tom", 40], ["fynn", 20]]), new Map(), 5, items);
  assert.equal(b.treffer, 130);
});

test("Shop-Sachen nur nach Kauf im Profil nutzbar, Sticker aus Packs", () => {
  const e = { level: 1, abzeichen: [], pokale: 0 };
  const p = { rahmen: "rahmen-neon", namensfarbe: "name-gold", theme: "theme-neon", titel: "☕ Kaffee-Junkie" };
  assert.deepEqual(profilBereinigen(p, e).rahmen, null);
  const ok = profilBereinigen(p, { ...e, gekauft: ["rahmen-neon", "name-gold", "theme-neon", "titel-kaffee"] });
  assert.equal(ok.rahmen, "rahmen-neon");
  assert.equal(ok.namensfarbe, "name-gold");
  assert.equal(ok.theme, "theme-neon");
  assert.equal(ok.titel, "☕ Kaffee-Junkie");
  assert.equal(freischaltungen(e).themes.length, 4);
  const s = stickerVon([kauf("sticker-hype", 60)], "tom");
  assert.equal(Object.keys(s).length, 4);
  assert.equal(s["sticker-hype-0"].emoji, "🚀");
});
