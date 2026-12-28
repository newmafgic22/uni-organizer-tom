// Lernlauf: holt Themen aus der App, lässt Claude Code Lernmaterial schreiben und lädt es hoch.
// Läuft in GitHub Actions und stößt sich selbst wieder an, solange etwas in der Warteschlange ist. Macht so viele Themen, bis das Abo-Limit erreicht ist.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { ausschnittSeiten } from "../src/lib/altklausur.ts";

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
// Erfahrungen aus echten Klausuren (Meta-Regeln, fachübergreifend): an die Prompts für neue Fragen und Karten anhängen
const KALIBRIERUNG = readFileSync(new URL("./kalibrierung.md", import.meta.url), "utf8");
const PROMPT = readFileSync(new URL("./prompt.md", import.meta.url), "utf8") + "\n\n" + KALIBRIERUNG;
const PROMPT_ALTKLAUSUR = readFileSync(new URL("./prompt-altklausur.md", import.meta.url), "utf8");
const PROMPT_UEBUNG = readFileSync(new URL("./prompt-uebung.md", import.meta.url), "utf8");
const PROMPT_KORREKTUR = readFileSync(new URL("./prompt-korrektur.md", import.meta.url), "utf8");
const PROMPT_GLIEDERUNG = readFileSync(new URL("./prompt-gliederung.md", import.meta.url), "utf8");
const PROMPT_GLOSSAR = readFileSync(new URL("./prompt-glossar.md", import.meta.url), "utf8");
const PROMPT_FORMELN = readFileSync(new URL("./prompt-formeln.md", import.meta.url), "utf8");
const PROMPT_SPICKZETTEL = readFileSync(new URL("./prompt-spickzettel.md", import.meta.url), "utf8");
const PROMPT_HAEUFIGKEIT = readFileSync(new URL("./prompt-haeufigkeit.md", import.meta.url), "utf8");
const PROMPT_KARTEN = readFileSync(new URL("./prompt-karten.md", import.meta.url), "utf8") + "\n\n" + KALIBRIERUNG;
const PROMPT_GRAFIKEN = readFileSync(new URL("./prompt-grafiken.md", import.meta.url), "utf8");
const PROMPT_GRAFIKEN_PRUEFEN = readFileSync(new URL("./prompt-grafiken-pruefen.md", import.meta.url), "utf8");
const GRAFIK_FORMAT = readFileSync(new URL("./grafik-format.md", import.meta.url), "utf8");
const WERKZEUG = join(dirname(fileURLToPath(import.meta.url)), "grafik-werkzeug.mjs");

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

function claude(prompt, cwd, ergebnisDatei = "katalog.json", werkzeuge = "Read,Write,Edit", maxTurns = "60") {
  const r = spawnSync(
    "claude",
    ["-p", prompt, "--allowedTools", werkzeuge, "--max-turns", maxTurns, "--output-format", "json"],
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

/**
 * Sammeldatei (alle Altklausuren in einer PDF): nur die Seiten des gewünschten Termins als eigene PDFs ablegen,
 * damit Claude nicht jedes Mal alle Klausuren lesen muss. Gibt die Zeilen für den Auftrag zurück (oder null, wenn es nicht klappt).
 */
function sammeldateiZerlegen(dir, datei, { marke, alle }) {
  try {
    const quelle = join(dir, datei);
    const text = spawnSync("pdftotext", ["-layout", quelle, "-"], { encoding: "utf8", maxBuffer: 100 * 1024 * 1024 });
    if (text.status !== 0) return null;
    const seiten = text.stdout.replace(/\f$/, "").split("\f");
    const { klausur, loesung } = ausschnittSeiten(seiten, marke, alle ?? []);
    if (!klausur.length || klausur.length + loesung.length > 60) return null;
    const zeilen = [];
    for (const [name, nummern, was] of [["klausur_ausschnitt.pdf", klausur, "Klausur"], ["loesung_ausschnitt.pdf", loesung, "dieselbe Klausur mit Lösungen und Anmerkungen des Dozenten"]]) {
      if (!nummern.length) continue;
      const von = nummern[0], bis = nummern.at(-1);
      if (spawnSync("pdfseparate", ["-f", String(von), "-l", String(bis), quelle, join(dir, "seite-%d.pdf")]).status !== 0) return null;
      const einzeln = nummern.map((n) => join(dir, `seite-${n}.pdf`));
      if (spawnSync("pdfunite", [...einzeln, join(dir, name)]).status !== 0) return null;
      for (const e of einzeln) rmSync(e, { force: true });
      zeilen.push(`- \`${name}\` (${was}, ${nummern.length} Seiten)`);
    }
    rmSync(quelle, { force: true });
    console.log(`  Sammeldatei: Klausur Seiten ${klausur[0]}–${klausur.at(-1)}${loesung.length ? `, Lösung Seiten ${loesung[0]}–${loesung.at(-1)}` : ""}`);
    return zeilen;
  } catch {
    return null;
  }
}

/** folien.pdf auf die Seiten 1 bis bis kürzen (für Stoffgrenzen). false, wenn das nicht geklappt hat. */
function folienKuerzen(dir, bis) {
  const quelle = join(dir, "folien.pdf");
  const teile = join(dir, "kurz");
  mkdirSync(teile, { recursive: true });
  try {
    if (spawnSync("pdfseparate", ["-f", "1", "-l", String(bis), quelle, join(teile, "seite-%d.pdf")]).status !== 0) return false;
    const seiten = Array.from({ length: bis }, (_, i) => join(teile, `seite-${i + 1}.pdf`)).filter((d) => existsSync(d));
    if (!seiten.length || spawnSync("pdfunite", [...seiten, quelle]).status !== 0) return false;
    console.log(`  Folien auf 1–${bis} gekürzt (Stoffgrenze)`);
    return true;
  } finally {
    rmSync(teile, { recursive: true, force: true });
  }
}

function leseJson(datei) {
  let t = readFileSync(datei, "utf8").trim();
  t = t.replace(/^```(?:json)?\s*|\s*```$/g, "");
  return JSON.parse(t);
}

if (process.argv.includes("--pruefen")) {
  let { anzahl } = await app({ aktion: "anzahl" });
  console.log(`${anzahl} Thema/Themen in der Warteschlange.`);
  if (process.env.MODUS === "stand") {
    // nur Überblick ins Protokoll schreiben, nichts bearbeiten
    const { kurse } = await app({ aktion: "stand" });
    for (const k of kurse ?? []) {
      console.log(`\n== ${k.name} (Gliederung ${k.gliederung_at ?? "-"}, Formeln ${k.formeln_at ?? "-"})`);
      for (const d of k.dateien) {
        const t = d.thema;
        const st = t ? `${t.status} [${t.art}] „${t.titel}“ Fragen:${t.fragen ?? "?"} K:${t.karten ? 1 : 0} G:${t.grafik ? 1 : 0} Gl:${t.glossar ? 1 : 0}${t.status !== "fertig" ? ` Versuche:${t.versuche} Fehler:${t.fehler ?? ""}` : ""}` : "kein Thema";
        console.log(`STAND ${d.datei} (${d.kb} KB${d.text ? "" : ", ohne Text"}${d.altklausur ? ", Altklausur:" + d.altklausur : ""}) -> ${st}`);
      }
    }
    anzahl = 0;
  }
  if (process.env.MODUS === "korrigieren") {
    // geprüfte Korrekturen aus src/lib/korrekturen.ts eintragen, sonst nichts bearbeiten
    const { geaendert } = await app({ aktion: "korrigieren" });
    for (const g of geaendert ?? []) console.log(`KORRIGIERT ${g.titel}: ${g.anzahl}${g.fehler ? ` FEHLER ${g.fehler}` : ""}`);
    console.log(`${geaendert?.length ?? 0} Themen korrigiert.`);
    anzahl = 0;
  }
  if ((process.env.MODUS ?? "").startsWith("export:")) {
    // Lernstoff und Altklausur-Aufgaben eines Fachs ins Protokoll schreiben (gepackt, in Zeilen "EXPORT <nr> <base64>"), nichts bearbeiten
    // "export:<Fach>" oder "export:<Fach>::<Suchmuster>" (Textstellen aus den Original-Dateien)
    const [kurs, suche] = process.env.MODUS.slice(7).split("::");
    const daten = await app({ aktion: "export", kurs, suche });
    const b64 = gzipSync(Buffer.from(JSON.stringify(daten))).toString("base64");
    // auf das vollständige Schreiben warten: sonst schneidet process.exit unten die Ausgabe ab
    let text = "";
    for (let i = 0; i * 4000 < b64.length; i++) text += `EXPORT ${i} ${b64.slice(i * 4000, (i + 1) * 4000)}\n`;
    await new Promise((ok) => process.stdout.write(`${text}EXPORT-ENDE ${b64.length}\n`, ok));
    anzahl = 0;
  }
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

// Formelsammlung je Fach mit Rechenstoff (VWL, Analysis, QM): Formeln mit Beispiel und Übungsaufgabe
let formelRunden = 0;
while (!limitErreicht && formelRunden < 4 && Date.now() < ENDE) {
  let fach;
  try {
    ({ fach } = await app({ aktion: "formeln_holen" }));
  } catch (e) {
    console.log("App nicht erreichbar:", e.message);
    break;
  }
  if (!fach) break;
  formelRunden++;
  console.log(`\n∑ Formelsammlung: ${fach.name} (${fach.themen.length} Themen, ${fach.altklausuren.length} Altklausuren)`);
  const dir = join(process.cwd(), "arbeit", `formeln-${fach.id}`);
  mkdirSync(join(dir, "themen"), { recursive: true });
  mkdirSync(join(dir, "altklausur"), { recursive: true });
  const liste = [];
  for (const [i, t] of fach.themen.entries()) {
    const datei = `themen/${String(i + 1).padStart(2, "0")}.md`;
    writeFileSync(join(dir, datei), t.zusammenfassung);
    liste.push(`- \`${t.id}\` – ${t.titel} → \`${datei}\``);
  }
  writeFileSync(join(dir, "themen.txt"), liste.join("\n"));
  for (const [i, a] of fach.altklausuren.entries()) writeFileSync(join(dir, `altklausur/${String(i + 1).padStart(2, "0")}.md`), `# ${a.titel}\n\n${a.aufgaben.join("\n\n")}`);
  writeFileSync(join(dir, "klausur.txt"), fach.klausur_info?.trim() || "Keine besonderen Infos zur Klausur bekannt.");
  const c = claude(PROMPT_FORMELN.replaceAll("{{FACH}}", fach.name), dir, "formeln.json", "Read,Write,Edit", "80");
  if (c.limit) {
    console.log("Abo-Limit erreicht.");
    if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, "limit=ja\n", { flag: "a" });
    limitErreicht = true;
    break;
  }
  try {
    if (!c.ok) throw new Error("Claude-Fehler: " + c.out);
    const r = await app({ aktion: "formeln_ergebnis", id: fach.id, formeln: leseJson(join(dir, "formeln.json")) });
    console.log(`✓ ${r.formeln} Formeln`);
  } catch (e) {
    console.log("✗", e.message);
  }
}

// Altklausur-Häufigkeit der Formeln: jede Formel den Aufgaben echter Altklausuren zuordnen (Sortierung „am häufigsten dran“)
let haeufigRunden = 0;
while (!limitErreicht && haeufigRunden < 4 && Date.now() < ENDE) {
  let fach;
  try {
    ({ fach } = await app({ aktion: "haeufigkeit_holen" }));
  } catch (e) {
    console.log("App nicht erreichbar:", e.message);
    break;
  }
  if (!fach) break;
  haeufigRunden++;
  console.log(`\n📊 Formel-Häufigkeit: ${fach.name} (${fach.formeln.length} Formeln, ${fach.klausuren.length} Altklausuren)`);
  const dir = join(process.cwd(), "arbeit", `haeufigkeit-${fach.id}`);
  mkdirSync(join(dir, "altklausuren"), { recursive: true });
  writeFileSync(
    join(dir, "formeln.md"),
    fach.formeln.map((f) => `- \`${f.id}\` **${f.name}** (${f.gruppe}): $${f.formel}$${f.wann ? ` – ${f.wann}` : ""}`).join("\n"),
  );
  for (const k of fach.klausuren)
    writeFileSync(join(dir, `altklausuren/${k.id}.md`), `# ${k.id}: ${k.titel}\n\n${k.aufgaben.map((a) => `## ${a.id}\n${a.text}`).join("\n\n")}`);
  const c = claude(PROMPT_HAEUFIGKEIT.replaceAll("{{FACH}}", fach.name), dir, "zuordnung.json", "Read,Write,Edit", "80");
  if (c.limit) {
    console.log("Abo-Limit erreicht.");
    if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, "limit=ja\n", { flag: "a" });
    limitErreicht = true;
    break;
  }
  try {
    if (!c.ok) throw new Error("Claude-Fehler: " + c.out);
    const r = await app({ aktion: "haeufigkeit_ergebnis", id: fach.id, basis: fach.basis, zuordnung: leseJson(join(dir, "zuordnung.json")) });
    console.log(`✓ ${r.formeln} Formeln kamen in ${r.klausuren} Altklausuren vor`);
  } catch (e) {
    console.log("✗", e.message);
  }
}

// Spickzettel-Vorschlag für Fächer, in denen einer erlaubt ist (QM: 2 Seiten)
let spickRunden = 0;
while (!limitErreicht && spickRunden < 2 && Date.now() < ENDE) {
  let fach;
  try {
    ({ fach } = await app({ aktion: "spickzettel_holen" }));
  } catch (e) {
    console.log("App nicht erreichbar:", e.message);
    break;
  }
  if (!fach) break;
  spickRunden++;
  console.log(`\n✎ Spickzettel: ${fach.name} (${fach.themen.length} Themen, ${fach.altklausuren.length} Altklausuren)`);
  const dir = join(process.cwd(), "arbeit", `spickzettel-${fach.id}`);
  mkdirSync(join(dir, "themen"), { recursive: true });
  mkdirSync(join(dir, "aufgaben"), { recursive: true });
  const liste = [];
  for (const [i, t] of fach.themen.entries()) {
    const nr = String(i + 1).padStart(2, "0");
    writeFileSync(join(dir, `themen/${nr}.md`), t.zusammenfassung);
    liste.push(`- ${t.titel} → \`themen/${nr}.md\``);
    if (t.aufgaben.length) writeFileSync(join(dir, `aufgaben/uebung-${nr}.md`), `# Übungsaufgaben: ${t.titel}\n\n${t.aufgaben.join("\n\n")}`);
  }
  writeFileSync(join(dir, "themen.txt"), liste.join("\n"));
  for (const [i, a] of fach.altklausuren.entries()) writeFileSync(join(dir, `aufgaben/altklausur-${String(i + 1).padStart(2, "0")}.md`), `# ${a.titel}\n\n${a.aufgaben.join("\n\n")}`);
  writeFileSync(join(dir, "formeln.md"), fach.formeln || "(noch keine Formelsammlung)");
  writeFileSync(join(dir, "klausur.txt"), fach.klausur_info?.trim() || "Keine besonderen Infos zur Klausur bekannt.");
  const c = claude(PROMPT_SPICKZETTEL.replaceAll("{{FACH}}", fach.name).replaceAll("{{MAX}}", String(fach.max_zeichen)), dir, "spickzettel.json", "Read,Write,Edit", "80");
  if (c.limit) {
    console.log("Abo-Limit erreicht.");
    if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, "limit=ja\n", { flag: "a" });
    limitErreicht = true;
    break;
  }
  try {
    if (!c.ok) throw new Error("Claude-Fehler: " + c.out);
    const r = await app({ aktion: "spickzettel_ergebnis", id: fach.id, spickzettel: leseJson(join(dir, "spickzettel.json")) });
    console.log(`✓ ${r.bloecke} Blöcke, ${r.zeichen} Zeichen`);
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

// Karteikarten: je fertigem Thema kurze Frage-Antwort-Karten (schnell und günstig, daher vor den Grafiken)
let kartenRunden = 0;
async function karteikarten(vorThemen) {
  while (!limitErreicht && kartenRunden < 40 && Date.now() < ENDE) {
    let thema;
    try {
      ({ thema } = await app({ aktion: "karten_holen", vor_themen: vorThemen }));
    } catch (e) {
      console.log("App nicht erreichbar:", e.message);
      return;
    }
    if (!thema) return;
    console.log(`\n🗂️ Karteikarten: ${thema.fach} – ${thema.titel}`);
    const dir = join(process.cwd(), "arbeit", `karten-${thema.id}`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "zusammenfassung.md"), thema.zusammenfassung);
    writeFileSync(join(dir, "klausur.txt"), thema.klausur_info?.trim() || "Keine besonderen Infos zur Klausur bekannt.");
    writeFileSync(join(dir, "fragen.txt"), (thema.katalog ?? []).map((f) => `- ${f}`).join("\n") || "(keine)");
    writeFileSync(join(dir, "begriffe.txt"), (thema.begriffe ?? []).join("\n") || "(keine)");
    const c = claude(PROMPT_KARTEN.replaceAll("{{FACH}}", thema.fach).replaceAll("{{TITEL}}", thema.titel), dir, "karten.json", "Read,Write,Edit", "30");
    kartenRunden++;
    if (c.limit) {
      console.log("Abo-Limit erreicht.");
      if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, "limit=ja\n", { flag: "a" });
      limitErreicht = true;
      return;
    }
    try {
      if (!c.ok) throw new Error("Claude-Fehler: " + c.out);
      const r = await app({ aktion: "karten_ergebnis", id: thema.id, karten: leseJson(join(dir, "karten.json")) });
      console.log(`✓ ${r.karten} Karten`);
    } catch (e) {
      console.log("✗", e.message);
    }
  }
}
await karteikarten(true);

// Grafiken: je fertigem Thema eine Runde „erstellen“ und eine unabhängige Runde „prüfen“ (Korrektheit vor Menge).
// vorThemen: nur Themen, deren Klausur nicht später ist als die des nächsten wartenden Themas.
let grafikRunden = 0;
async function grafiken(vorThemen) {
  const { endfassung } = await import(WERKZEUG);
  while (!limitErreicht && grafikRunden < 20 && Date.now() < ENDE) {
    let thema;
    try {
      ({ thema } = await app({ aktion: "grafik_holen", vor_themen: vorThemen }));
    } catch (e) {
      console.log("App nicht erreichbar:", e.message);
      return;
    }
    if (!thema) return;
    grafikRunden++;
    console.log(`\n🖼 Grafiken: ${thema.fach} – ${thema.titel}`);
    const dir = join(process.cwd(), "arbeit", `grafik-${thema.id}`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "FORMAT.md"), GRAFIK_FORMAT);
    writeFileSync(join(dir, "grafik.mjs"), `import ${JSON.stringify(WERKZEUG)};\n`);
    writeFileSync(join(dir, "zusammenfassung.md"), thema.zusammenfassung);
    writeFileSync(join(dir, "material.txt"), thema.text || "(kein Text)");
    writeFileSync(join(dir, "aufgaben.json"), JSON.stringify(thema.aufgaben ?? [], null, 1));
    writeFileSync(join(dir, "katalog.json"), JSON.stringify(thema.katalog ?? [], null, 1));
    writeFileSync(join(dir, "begriffe.txt"), (thema.begriffe ?? []).join("\n") || "(noch keine)");
    writeFileSync(join(dir, "klausur.txt"), thema.klausur_info?.trim() || "Keine besonderen Infos zur Klausur bekannt.");
    let folien = "";
    if (thema.pdf_url) {
      const r = await holeMitRetry(thema.pdf_url).catch(() => null);
      if (r?.ok) {
        writeFileSync(join(dir, "folien.pdf"), Buffer.from(await r.arrayBuffer()));
        folien = `- \`folien.pdf\`: die Originalfolien (${thema.dateiname}); mit dem Read-Tool lesbar, Seiten mit \`node grafik.mjs seite N\` als Bild`;
        // Stoffgrenze: nur die klausurrelevanten Folien 1 bis bis_folie behalten
        if (thema.bis_folie && !folienKuerzen(dir, thema.bis_folie)) {
          rmSync(join(dir, "folien.pdf"), { force: true });
          folien = "";
        }
      }
    }
    const ersetzen = (p) =>
      p.replaceAll("{{FACH}}", thema.fach).replaceAll("{{TITEL}}", thema.titel)
        .replaceAll("{{FOLIEN}}", folien ? `\n${folien}` : "\n- (keine Folien-PDF: Typ `folie` geht bei diesem Thema nicht)")
        .replaceAll("{{ALTKLAUSUR}}", thema.art === "altklausur" ? " – bei dieser Altklausur sind das die Klausuraufgaben mit Musterlösung; Zeichnungen dort sind besonders wichtig" : "");
    const werkzeuge = "Read,Write,Edit,Bash(node grafik.mjs pruefen),Bash(node grafik.mjs seite:*)";
    const melden = (urteil) => {
      if (urteil.limit) {
        console.log("Abo-Limit erreicht.");
        if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, "limit=ja\n", { flag: "a" });
        limitErreicht = true;
      }
      return urteil.limit;
    };
    const a = claude(ersetzen(PROMPT_GRAFIKEN), dir, "__nie__", werkzeuge, "80");
    if (melden(a)) return;
    if (!a.ok) {
      console.log("✗ Erstellen:", a.out.slice(-300));
      continue;
    }
    const b = claude(ersetzen(PROMPT_GRAFIKEN_PRUEFEN), dir, "pruefung.json", werkzeuge, "60");
    if (melden(b)) return;
    if (!b.ok) {
      console.log("✗ Prüfen:", b.out.slice(-300));
      continue;
    }
    try {
      const e = endfassung(dir, thema.id);
      if (e.bilder.length) {
        const { links } = await app({ aktion: "grafik_upload", id: thema.id, dateien: e.bilder });
        for (const d of e.bilder) {
          if (!links[d]) throw new Error(`kein Upload-Link für ${d}`);
          const r = await holeMitRetry(links[d], { method: "PUT", headers: { "content-type": "image/png", "x-upsert": "true" }, body: readFileSync(join(dir, "bilder", d)) });
          if (!r.ok) throw new Error(`Upload ${d}: HTTP ${r.status}`);
        }
      }
      let pruefung = null;
      try {
        pruefung = leseJson(join(dir, "pruefung.json"));
      } catch {}
      const r = await app({ aktion: "grafik_ergebnis", id: thema.id, zusammenfassung: e.zusammenfassung, aufgaben: e.aufgaben, katalog: e.katalog, pruefung });
      const entfernt = Array.isArray(pruefung) ? pruefung.filter((x) => x?.urteil === "entfernt").length : 0;
      console.log(`✓ ${r.grafiken} Grafik(en)${entfernt ? `, ${entfernt} vom Prüfer entfernt` : ""}${e.entfernt ? `, ${e.entfernt} ungültig` : ""}`);
    } catch (e) {
      console.log("✗", e.message);
    }
  }
}
await grafiken(true);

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
  if (t.art === "altklausur" || t.art === "uebung") {
    const dateien = [];
    for (const [i, p] of (t.pdfs ?? []).entries()) {
      const r = await holeMitRetry(p.pdf_url).catch(() => null);
      if (!r?.ok) continue;
      const datei = `${p.rolle}_${i + 1}.pdf`;
      writeFileSync(join(dir, datei), Buffer.from(await r.arrayBuffer()));
      dateien.push(`- \`${datei}\` (${p.rolle === "loesung" ? "Lösung/Musterlösung" : t.art === "uebung" ? "Übungsblatt" : "Klausur"}): ${p.dateiname}`);
    }
    if (t.ausschnitt && dateien.length) {
      const teile = sammeldateiZerlegen(dir, "klausur_1.pdf", t.ausschnitt);
      if (teile) dateien.splice(0, dateien.length, ...teile);
      else dateien.push(`- Achtung: Die PDF enthält viele Klausuren hintereinander. Bearbeite **nur** die Klausur, in deren Kopf „${t.ausschnitt.marke}“ steht (zuerst die Klausur, direkt danach dieselbe Klausur mit Lösungen).`);
    }
    writeFileSync(join(dir, "vorlesungen.txt"), (t.vorlesungen ?? []).join("\n") || "(keine Liste)");
    prompt = (t.art === "uebung" ? PROMPT_UEBUNG : PROMPT_ALTKLAUSUR).replaceAll("{{KURS}}", t.kurs)
      .replaceAll("{{TITEL}}", t.titel)
      .replaceAll("{{DATEIEN}}", dateien.length ? dateien.join("\n") : "- (keine PDFs, nur material.txt)");
  }
  const zusatz = [];
  for (const [i, z] of (prompt ? [] : (t.zusatz ?? [])).entries()) {
    const art = z.art === "altklausur" ? "Altklausur" : z.art === "folien" ? "Folien der Vorlesung (Handout), genauso wichtig wie material.txt" : "Literatur zur Vorlesung";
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
await karteikarten(false);
await grafiken(false);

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
console.log(`\n${gegliedert} Gliederung(en), ${glossarRunden} Glossar-Runde(n), ${kartenRunden} Karteikarten-Runde(n), ${formelRunden} Formelsammlung(en), ${spickRunden} Spickzettel,${grafikRunden} Grafik-Runde(n), ${erledigt} Thema/Themen erledigt, ${korrigiert} Korrektur(en).`);
