// Lernlauf: holt Themen aus der App, lässt Claude Code Lernmaterial schreiben und lädt es hoch.
// Läuft in GitHub Actions und stößt sich selbst wieder an, solange etwas in der Warteschlange ist. Macht so viele Themen, bis das Abo-Limit erreicht ist.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const APP = process.env.APP_URL ?? "https://uni-organizer-tom-ufyt.vercel.app";
const MAX_THEMEN = Number(process.env.MAX_THEMEN ?? 40);
const ENDE = Date.now() + Number(process.env.MAX_MINUTEN ?? 50) * 60_000;

/** fetch mit Wiederholung: kurze Netzwerkaussetzer sollen keinen Lauf abbrechen */
async function holeMitRetry(url, opt = {}, versuche = 5) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, opt);
      if (r.status >= 500 && i < versuche) throw new Error(`HTTP ${r.status}`);
      return r;
    } catch (e) {
      if (i >= versuche) throw e;
      console.log(`  (Netzwerkfehler: ${e.message}, neuer Versuch ${i + 1}/${versuche})`);
      await new Promise((ok) => setTimeout(ok, 2000 * i * i));
    }
  }
}
const MODUS = process.env.MODUS ?? "alle";
const PROMPT = readFileSync(new URL("./prompt.md", import.meta.url), "utf8");
const PROMPT_ALTKLAUSUR = readFileSync(new URL("./prompt-altklausur.md", import.meta.url), "utf8");
const PROMPT_KORREKTUR = readFileSync(new URL("./prompt-korrektur.md", import.meta.url), "utf8");
const PROMPT_GLIEDERUNG = readFileSync(new URL("./prompt-gliederung.md", import.meta.url), "utf8");
const PROMPT_GLOSSAR = readFileSync(new URL("./prompt-glossar.md", import.meta.url), "utf8");

async function oidc() {
  const url = process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
  const tok = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
  if (!url || !tok) throw new Error("Kein OIDC (permissions: id-token: write fehlt?)");
  const r = await holeMitRetry(`${url}&audience=uni-organizer-lernlauf`, { headers: { Authorization: `bearer ${tok}` } });
  return (await r.json()).value;
}

async function app(body) {
  const r = await holeMitRetry(`${APP}/api/lernlauf`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${await oidc()}` },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`App ${r.status}: ${j.fehler ?? ""}`);
  return j;
}

function claude(prompt, cwd, ergebnisDatei = "katalog.json") {
  const r = spawnSync(
    "claude",
    ["-p", prompt, "--allowedTools", "Read,Write,Edit", "--max-turns", "60", "--output-format", "json"],
    { cwd, encoding: "utf8", timeout: 25 * 60_000, maxBuffer: 50 * 1024 * 1024 },
  );
  const out = `${r.stdout ?? ""}\n${r.stderr ?? ""}`;
  let info = {};
  try {
    info = JSON.parse(r.stdout);
  } catch {}
  const limit = /usage limit|rate limit|limit reached|reset at|credit balance|429/i.test(out) && !existsSync(join(cwd, ergebnisDatei)) && !existsSync(join(cwd, "antworten.json"));
  return { ok: r.status === 0 && !info.is_error, limit, out: out.slice(-1500), kosten: info.total_cost_usd };
}

function leseJson(datei) {
  let t = readFileSync(datei, "utf8").trim();
  t = t.replace(/^```(?:json)?\s*|\s*```$/g, "");
  return JSON.parse(t);
}

if (process.argv.includes("--pruefen")) {
  const { anzahl } = await app({ aktion: "anzahl" });
  console.log(`${anzahl} Thema/Themen in der Warteschlange.`);
  if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, `anzahl=${anzahl}\n`, { flag: "a" });
  process.exit(0);
}

// Zuerst Fach-Gliederungen (≤5 Kapitel je Fach): geht schnell und macht die Zusammenfassungen übersichtlich
let gegliedert = 0;
let limitErreicht = false;
while (gegliedert < 6 && Date.now() < ENDE) {
  let fach;
  try {
    ({ fach } = await app({ aktion: "gliederung_holen" }));
  } catch (e) {
    console.log("App nicht erreichbar:", e.message);
    break;
  }
  if (!fach) break;
  console.log(`\n▤ Gliederung: ${fach.name} (${fach.themen.length} Themen)`);
  const dir = join(process.cwd(), "arbeit", `gliederung-${fach.id}`);
  mkdirSync(join(dir, "themen"), { recursive: true });
  const liste = [];
  for (const [i, t] of fach.themen.entries()) {
    const datei = `themen/${String(i + 1).padStart(2, "0")}.md`;
    writeFileSync(join(dir, datei), t.zusammenfassung);
    liste.push(`- \`${t.id}\` – ${t.titel} → \`${datei}\``);
  }
  writeFileSync(join(dir, "themen.txt"), liste.join("\n"));
  writeFileSync(join(dir, "klausur.txt"), fach.klausur_info?.trim() || "Keine besonderen Infos zur Klausur bekannt.");
  if (fach.bisher) writeFileSync(join(dir, "bisher.json"), JSON.stringify(fach.bisher, null, 2));
  const c = claude(
    PROMPT_GLIEDERUNG.replaceAll("{{KURS}}", fach.name).replaceAll("{{BISHER}}", fach.bisher ? "Es gibt schon eine Gliederung (`bisher.json`), aber neue Themen sind dazugekommen. Behalte sie möglichst bei und ordne die neuen Themen ein (Kapitel dürfen angepasst werden)." : ""),
    dir,
    "gliederung.json",
  );
  if (c.limit) {
    console.log("Abo-Limit erreicht.");
    if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, "limit=ja\n", { flag: "a" });
    limitErreicht = true;
    break;
  }
  try {
    if (!c.ok) throw new Error("Claude-Fehler: " + c.out);
    const r = await app({ aktion: "gliederung_ergebnis", id: fach.id, gliederung: leseJson(join(dir, "gliederung.json")) });
    gegliedert++;
    console.log(`✓ ${r.kapitel} Kapitel`);
  } catch (e) {
    console.log("✗", e.message);
  }
}

// Glossar: Fachbegriffe aus fertigen Themen sammeln (alle Kurse gemeinsam), je Runde bis zu 4 Themen eines Fachs.
// vorThemen: nur Fächer, deren Klausur nicht später ist als die des nächsten wartenden Themas (strikte Klausur-Reihenfolge).
let glossarRunden = 0;
async function glossar(vorThemen) {
  while (!limitErreicht && glossarRunden < 30 && Date.now() < ENDE) {
    let paket;
    try {
      ({ paket } = await app({ aktion: "glossar_holen", vor_themen: vorThemen }));
    } catch (e) {
      console.log("App nicht erreichbar:", e.message);
      return;
    }
    if (!paket) return;
    console.log(`\n📖 Glossar: ${paket.fach} (${paket.themen.length} Themen, ${paket.vorhanden.length} Begriffe vorhanden)`);
    const dir = join(process.cwd(), "arbeit", `glossar-${paket.themen[0].id}`);
    mkdirSync(join(dir, "themen"), { recursive: true });
    const liste = [];
    for (const [i, t] of paket.themen.entries()) {
      const datei = `themen/${String(i + 1).padStart(2, "0")}.md`;
      writeFileSync(join(dir, datei), t.zusammenfassung);
      liste.push(`- ${t.titel} → \`${datei}\``);
    }
    writeFileSync(join(dir, "themen.txt"), liste.join("\n"));
    writeFileSync(join(dir, "vorhanden.json"), JSON.stringify(paket.vorhanden, null, 1));
    const c = claude(PROMPT_GLOSSAR.replaceAll("{{FACH}}", paket.fach), dir, "glossar.json");
    glossarRunden++;
    if (c.limit) {
      console.log("Abo-Limit erreicht.");
      if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, "limit=ja\n", { flag: "a" });
      limitErreicht = true;
      return;
    }
    try {
      if (!c.ok) throw new Error("Claude-Fehler: " + c.out);
      const r = await app({ aktion: "glossar_ergebnis", themen: paket.themen.map((t) => t.id), begriffe: leseJson(join(dir, "glossar.json")) });
      console.log(`✓ ${r.neu} neue Begriffe, ${r.ergaenzt} ergänzt`);
    } catch (e) {
      console.log("✗", e.message);
    }
  }
}
await glossar(true);

let erledigt = 0;
while (!limitErreicht && erledigt < MAX_THEMEN && Date.now() < ENDE) {
  let themen;
  try {
    ({ themen } = await app({ aktion: "holen", anzahl: 1, modus: MODUS }));
  } catch (e) {
    console.log("App nicht erreichbar:", e.message);
    break;
  }
  if (!themen?.length) {
    console.log("Warteschlange leer.");
    break;
  }
  const t = themen[0];
  console.log(`\n▶ ${t.kurs} – ${t.titel} (${t.text.length} Zeichen, ${t.zusatz?.length ?? 0} Zusatzdateien)`);
  const dir = join(process.cwd(), "arbeit", t.id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "material.txt"), t.text);
  writeFileSync(join(dir, "klausur.txt"), t.klausur_info?.trim() || "Keine besonderen Infos zur Klausur bekannt.");
  let prompt;
  if (t.art === "altklausur") {
    const dateien = [];
    for (const [i, p] of (t.pdfs ?? []).entries()) {
      const r = await holeMitRetry(p.pdf_url).catch(() => null);
      if (!r?.ok) continue;
      const datei = `${p.rolle}_${i + 1}.pdf`;
      writeFileSync(join(dir, datei), Buffer.from(await r.arrayBuffer()));
      dateien.push(`- \`${datei}\` (${p.rolle === "loesung" ? "Lösung/Musterlösung" : "Klausur"}): ${p.dateiname}`);
    }
    writeFileSync(join(dir, "vorlesungen.txt"), (t.vorlesungen ?? []).join("\n") || "(keine Liste)");
    prompt = PROMPT_ALTKLAUSUR.replaceAll("{{KURS}}", t.kurs)
      .replaceAll("{{TITEL}}", t.titel)
      .replaceAll("{{DATEIEN}}", dateien.length ? dateien.join("\n") : "- (keine PDFs, nur material.txt)");
  }
  const zusatz = [];
  for (const [i, z] of (prompt ? [] : (t.zusatz ?? [])).entries()) {
    const art = z.art === "altklausur" ? "Altklausur" : "Literatur zur Vorlesung";
    if (z.pdf_url) {
      const r = await holeMitRetry(z.pdf_url).catch(() => null);
      if (!r?.ok) continue;
      const datei = `${z.art}_${i + 1}.pdf`;
      writeFileSync(join(dir, datei), Buffer.from(await r.arrayBuffer()));
      zusatz.push(`- \`${datei}\` (${art}, eingescanntes PDF, mit dem Read-Tool seitenweise lesen): ${z.dateiname}`);
    } else {
      const datei = `${z.art}_${i + 1}.txt`;
      writeFileSync(join(dir, datei), `Datei: ${z.dateiname}\n\n${z.text}`);
      zusatz.push(`- \`${datei}\` (${art}): ${z.dateiname}`);
    }
  }
  prompt ??= PROMPT.replaceAll("{{KURS}}", t.kurs)
    .replaceAll("{{TITEL}}", t.titel)
    .replaceAll("{{ZUSATZ}}", zusatz.length ? zusatz.join("\n") : "- (keine)");
  const c = claude(prompt, dir);
  if (c.limit) {
    console.log("Abo-Limit erreicht, nächster Versuch in etwa 30 Minuten.");
    if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, "limit=ja\n", { flag: "a" });
    await app({ aktion: "fehler", id: t.id, meldung: "Limit erreicht, wird später fortgesetzt", limit: true }).catch(() => {});
    break;
  }
  try {
    if (!c.ok) throw new Error("Claude-Fehler: " + c.out);
    await app({
      aktion: "ergebnis",
      id: t.id,
      zusammenfassung: readFileSync(join(dir, "zusammenfassung.md"), "utf8"),
      katalog: leseJson(join(dir, "katalog.json")),
      aufgaben: existsSync(join(dir, "aufgaben.json")) ? leseJson(join(dir, "aufgaben.json")) : [],
    });
    erledigt++;
    console.log(`✓ fertig${c.kosten ? ` (entspricht ${c.kosten.toFixed(2)} $ API-Preis)` : ""}`);
  } catch (e) {
    console.log("✗", e.message);
    await app({ aktion: "fehler", id: t.id, meldung: e.message }).catch((x) => console.log("  Fehler konnte nicht gemeldet werden:", x.message));
  }
}
// Fachbegriffe der übrigen Fächer (und der gerade fertig gewordenen Themen)
await glossar(false);

// Gemeldete Fragen korrigieren (nach den neuen Themen, solange Zeit und Limit reichen)
let korrigiert = 0;
while (!limitErreicht && korrigiert < 20 && Date.now() < ENDE) {
  let thema;
  try {
    ({ thema } = await app({ aktion: "meldungen_holen" }));
  } catch (e) {
    console.log("App nicht erreichbar:", e.message);
    break;
  }
  if (!thema) break;
  console.log(`\n⚑ Korrektur: ${thema.kurs} – ${thema.titel} (${thema.meldungen.length} Meldung(en))`);
  const dir = join(process.cwd(), "arbeit", `korrektur-${thema.id}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "katalog.json"), JSON.stringify(thema.katalog ?? [], null, 2));
  writeFileSync(join(dir, "aufgaben.json"), JSON.stringify(thema.aufgaben ?? [], null, 2));
  writeFileSync(join(dir, "zusammenfassung.md"), thema.zusammenfassung ?? "");
  writeFileSync(join(dir, "material.txt"), thema.text ?? "");
  writeFileSync(join(dir, "meldungen.json"), JSON.stringify(thema.meldungen, null, 2));
  const c = claude(PROMPT_KORREKTUR.replaceAll("{{KURS}}", thema.kurs).replaceAll("{{TITEL}}", thema.titel), dir);
  if (c.limit) {
    console.log("Abo-Limit erreicht.");
    if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, "limit=ja\n", { flag: "a" });
    break;
  }
  try {
    if (!c.ok) throw new Error("Claude-Fehler: " + c.out);
    await app({
      aktion: "meldungen_ergebnis",
      id: thema.id,
      katalog: leseJson(join(dir, "katalog.json")),
      aufgaben: leseJson(join(dir, "aufgaben.json")),
      antworten: existsSync(join(dir, "antworten.json")) ? leseJson(join(dir, "antworten.json")) : [],
    });
    korrigiert++;
    console.log("✓ korrigiert");
  } catch (e) {
    console.log("✗", e.message);
    break;
  }
}
console.log(`\n${gegliedert} Gliederung(en), ${glossarRunden} Glossar-Runde(n), ${erledigt} Thema/Themen erledigt, ${korrigiert} Korrektur(en).`);
