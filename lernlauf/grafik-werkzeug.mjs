// Werkzeug für den Grafik-Lauf. Claude ruft es im Arbeitsordner als `node grafik.mjs …` auf:
//   node grafik.mjs pruefen      prüft alle Grafiken (zusammenfassung.md, aufgaben-grafiken.json, katalog-grafiken.json)
//                                und zeichnet jede als Bild nach vorschau/NN.png (zum Ansehen mit dem Read-Tool)
//   node grafik.mjs seite 12     zeigt Seite 12 von folien.pdf mit 10-%-Raster (für Folien-Ausschnitte)
// Der Lernlauf selbst nutzt `endfassung()`: schneidet Folien-Ausschnitte aus und setzt die Bildpfade ein.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pruefeGrafik, grafikSvgDatei } from "../src/lib/grafik.ts";

const BLOCK_RE = /^```grafik[^\S\n]*\n([\s\S]*?)\n```[^\S\n]*$/gm;

function lauf(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  if (r.error || r.status !== 0) throw new Error(`${cmd} fehlgeschlagen: ${r.error?.message ?? r.stderr?.slice(0, 300)}`);
  return r.stdout;
}

/** SVG-Text → PNG (rsvg-convert, sonst ImageMagick) */
function svgZuPng(svg, ziel, dir) {
  const tmp = join(dir, ".tmp.svg");
  writeFileSync(tmp, svg);
  try {
    lauf("rsvg-convert", ["-z", "2", "-o", ziel, tmp]);
  } catch {
    // Reserve (z. B. lokal ohne librsvg): Chromium über Playwright
    const js = `const{chromium}=require("playwright");(async()=>{const b=await chromium.launch();const p=await b.newPage({deviceScaleFactor:2});await p.goto("file://"+process.argv[1]);const e=await p.$("svg");await e.screenshot({path:process.argv[2]});await b.close()})().catch(e=>{console.error(e.message);process.exit(1)})`;
    lauf("node", ["-e", js, tmp, ziel]);
  } finally {
    rmSync(tmp, { force: true });
  }
}

function seitenGroesse(pdf, seite) {
  const info = lauf("pdfinfo", ["-f", String(seite), "-l", String(seite), pdf]);
  const m = info.match(new RegExp(`Page\\s+${seite} size:\\s*([\\d.]+) x ([\\d.]+)`)) ?? info.match(/Page size:\s*([\d.]+) x ([\d.]+)/);
  if (!m) throw new Error(`Seite ${seite} gibt es nicht`);
  return [Number(m[1]), Number(m[2])];
}
function seitenZahl(pdf) {
  return Number(lauf("pdfinfo", [pdf]).match(/Pages:\s*(\d+)/)?.[1] ?? 0);
}

/** Folien-Ausschnitt als PNG (150 dpi). ausschnitt = [x0, y0, x1, y1] als Anteile der Seite (0 … 1) */
function ausschneiden(pdf, seite, a, ziel, dpi = 150) {
  if (!existsSync(pdf)) throw new Error("folien.pdf fehlt – Folien-Ausschnitte gehen bei diesem Thema nicht");
  if (!Number.isInteger(seite) || seite < 1 || seite > seitenZahl(pdf)) throw new Error(`seite ${seite} gibt es nicht`);
  if (!Array.isArray(a) || a.length !== 4 || !a.every((v) => typeof v === "number" && v >= 0 && v <= 1) || a[2] <= a[0] || a[3] <= a[1])
    throw new Error("ausschnitt muss [x0, y0, x1, y1] mit Werten von 0 bis 1 sein (x0 < x1, y0 < y1)");
  if ((a[2] - a[0]) * (a[3] - a[1]) < 0.02) throw new Error("ausschnitt ist zu klein");
  const [w, h] = seitenGroesse(pdf, seite);
  const px = (v, s) => Math.round(((v * s) / 72) * dpi);
  const x = px(a[0], w), y = px(a[1], h), W = px(a[2] - a[0], w), H = px(a[3] - a[1], h);
  const basis = ziel.replace(/\.png$/, "");
  lauf("pdftoppm", ["-f", String(seite), "-l", String(seite), "-r", String(dpi), "-x", String(x), "-y", String(y), "-W", String(W), "-H", String(H), "-png", "-singlefile", pdf, basis]);
  return { breite: W, hoehe: H };
}

/** Alle Grafiken im Arbeitsordner mit Herkunft */
export function sammeln(dir) {
  const out = [];
  const md = existsSync(join(dir, "zusammenfassung.md")) ? readFileSync(join(dir, "zusammenfassung.md"), "utf8") : "";
  let abschnitt = "Anfang";
  let pos = 0;
  for (const m of md.matchAll(BLOCK_RE)) {
    for (const z of md.slice(pos, m.index).split("\n")) {
      const h = z.match(/^#{2,3}\s+(.+)/);
      if (h) abschnitt = h[1].trim();
    }
    pos = m.index;
    let g = null;
    let fehler = [];
    try {
      g = JSON.parse(m[1]);
    } catch (e) {
      fehler = [`kein gültiges JSON: ${e.message}`];
    }
    out.push({ wo: `Zusammenfassung, Abschnitt „${abschnitt}“`, g, fehler, roh: m[0] });
  }
  for (const [datei, art] of [["aufgaben-grafiken.json", "Übungsaufgabe"], ["katalog-grafiken.json", "Katalogfrage"]]) {
    if (!existsSync(join(dir, datei))) continue;
    let liste;
    try {
      liste = JSON.parse(readFileSync(join(dir, datei), "utf8"));
      if (!Array.isArray(liste)) throw new Error("keine Liste");
    } catch (e) {
      out.push({ wo: datei, g: null, fehler: [`${datei}: ${e.message}`] });
      continue;
    }
    for (const x of liste) out.push({ wo: `${art} nr ${x?.nr}`, g: x?.grafik ?? null, fehler: Number.isInteger(x?.nr) ? [] : ["nr fehlt (Index ab 0)"], datei, nr: x?.nr });
  }
  return out;
}

function pruefeEine(dir, x, ziel) {
  if (x.fehler.length || !x.g) return x.fehler.length ? x.fehler : ["leer"];
  if (x.g.typ === "folie" && !x.g.bild) {
    const f = pruefeGrafik({ ...x.g, bild: "vorschau" });
    if (f.length) return f;
    try {
      ausschneiden(join(dir, "folien.pdf"), x.g.seite, x.g.ausschnitt, ziel);
    } catch (e) {
      return [e.message];
    }
    return [];
  }
  const f = pruefeGrafik(x.g);
  if (f.length) return f;
  try {
    svgZuPng(grafikSvgDatei(x.g), ziel, dir);
  } catch (e) {
    return [`Vorschau ging nicht: ${e.message}`];
  }
  return [];
}

export function pruefen(dir) {
  const vorschau = join(dir, "vorschau");
  rmSync(vorschau, { recursive: true, force: true });
  mkdirSync(vorschau, { recursive: true });
  const alle = sammeln(dir);
  let ok = 0;
  const zeilen = [];
  alle.forEach((x, i) => {
    const ziel = join(vorschau, `${String(i + 1).padStart(2, "0")}.png`);
    const f = pruefeEine(dir, x, ziel);
    const titel = x.g?.titel ? `„${x.g.titel}“` : "";
    if (f.length) zeilen.push(`✗ Grafik ${i + 1} ${titel} (${x.wo}): ${f.join("; ")}`);
    else {
      ok++;
      zeilen.push(`✓ Grafik ${i + 1} ${titel} (${x.wo}) → vorschau/${String(i + 1).padStart(2, "0")}.png`);
    }
  });
  return { alle, ok, fehler: alle.length - ok, text: `${alle.length} Grafik(en), ${ok} in Ordnung, ${alle.length - ok} mit Fehlern.\n${zeilen.join("\n")}` };
}

/** Seite der Folien mit 10-%-Raster als PNG */
function seite(dir, n) {
  const pdf = join(dir, "folien.pdf");
  if (!existsSync(pdf)) throw new Error("folien.pdf fehlt");
  const z = seitenZahl(pdf);
  if (!(n >= 1 && n <= z)) throw new Error(`Seite ${n} gibt es nicht (1–${z})`);
  mkdirSync(join(dir, "vorschau"), { recursive: true });
  const basis = join(dir, "vorschau", `.seite-${n}`);
  lauf("pdftoppm", ["-f", String(n), "-l", String(n), "-r", "70", "-png", "-singlefile", pdf, basis]);
  const png = readFileSync(`${basis}.png`);
  const [w, h] = seitenGroesse(pdf, n).map((v) => Math.round((v / 72) * 70));
  let raster = "";
  for (let k = 1; k < 10; k++) {
    const x = (w * k) / 10, y = (h * k) / 10;
    raster += `<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="#e11d48" stroke-opacity=".55" stroke-width="1"/><text x="${x + 2}" y="11" font-size="10" fill="#e11d48">${k / 10}</text>`;
    raster += `<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="#2563eb" stroke-opacity=".55" stroke-width="1"/><text x="2" y="${y - 2}" font-size="10" fill="#2563eb">${k / 10}</text>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}"><image width="${w}" height="${h}" href="data:image/png;base64,${png.toString("base64")}" xlink:href="data:image/png;base64,${png.toString("base64")}"/>${raster}</svg>`;
  const ziel = join(dir, "vorschau", `seite-${n}.png`);
  svgZuPng(svg, ziel, dir);
  rmSync(`${basis}.png`, { force: true });
  return `Seite ${n} von ${z} → vorschau/seite-${n}.png (rote Zahlen = x-Anteil, blaue = y-Anteil)`;
}

/**
 * Endfassung für das Hochladen: ungültige Grafiken raus, Folien-Ausschnitte als Datei in bilder/ und mit Pfad `${themaId}/folie-N.png`.
 * Liefert { zusammenfassung, aufgaben, katalog, bilder, entfernt }.
 */
export function endfassung(dir, themaId) {
  const bilderDir = join(dir, "bilder");
  rmSync(bilderDir, { recursive: true, force: true });
  mkdirSync(bilderDir, { recursive: true });
  const bilder = [];
  let entfernt = 0;
  const fertig = (g) => {
    if (!g || typeof g !== "object") return null;
    if (g.typ === "folie" && !g.bild) {
      if (pruefeGrafik({ ...g, bild: "x" }).length) return null;
      const name = `folie-${bilder.length + 1}.png`;
      try {
        const masse = ausschneiden(join(dir, "folien.pdf"), g.seite, g.ausschnitt, join(bilderDir, name));
        bilder.push(name);
        const { seite: _s, ausschnitt: _a, ...rest } = g;
        return { ...rest, bild: `${themaId}/${name}`, ...masse };
      } catch {
        return null;
      }
    }
    return pruefeGrafik(g).length ? null : g;
  };
  const md = readFileSync(join(dir, "zusammenfassung.md"), "utf8").replace(BLOCK_RE, (roh, json) => {
    let g = null;
    try {
      g = fertig(JSON.parse(json));
    } catch {}
    if (!g) {
      entfernt++;
      return "";
    }
    return "```grafik\n" + JSON.stringify(g) + "\n```";
  });
  const liste = (datei) => {
    if (!existsSync(join(dir, datei))) return [];
    try {
      const l = JSON.parse(readFileSync(join(dir, datei), "utf8"));
      return (Array.isArray(l) ? l : [])
        .map((x) => {
          const g = Number.isInteger(x?.nr) ? fertig(x.grafik) : null;
          if (!g) entfernt++;
          return g ? { nr: x.nr, grafik: g } : null;
        })
        .filter(Boolean);
    } catch {
      return [];
    }
  };
  return { zusammenfassung: md.replace(/\n{3,}/g, "\n\n"), aufgaben: liste("aufgaben-grafiken.json"), katalog: liste("katalog-grafiken.json"), bilder, entfernt };
}

// Aufruf als Werkzeug
const [, skript, befehl, arg] = process.argv;
if (skript && /grafik(-werkzeug)?\.mjs$/.test(skript) && befehl) {
  const dir = process.cwd();
  try {
    if (befehl === "pruefen") console.log(pruefen(dir).text);
    else if (befehl === "seite") console.log(seite(dir, Number(arg)));
    else console.log("Befehle: pruefen | seite <nr>");
  } catch (e) {
    console.log("Fehler:", e.message);
    process.exitCode = 1;
  }
}
