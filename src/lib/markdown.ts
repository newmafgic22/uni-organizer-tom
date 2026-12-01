import { Marked, type TokenizerAndRendererExtension } from "marked";
import katex from "katex";
import { verlinken, type Verlinker } from "./glossar.ts";
import { grafikHtml, leseGrafik } from "./grafik.ts";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (s: string) => esc(s).replace(/"/g, "&quot;");

/** Formel mit KaTeX setzen; bei Fehlern den Rohtext zeigen statt abzustürzen */
function formel(tex: string, block: boolean) {
  try {
    return katex.renderToString(tex, { displayMode: block, throwOnError: false, strict: "ignore", output: "html" });
  } catch {
    return `<code>${esc(tex)}</code>`;
  }
}

// $$…$$ bzw. \[…\] als abgesetzte Formel
const blockFormel: TokenizerAndRendererExtension = {
  name: "blockFormel",
  level: "block",
  start: (src) => src.match(/\$\$|\\\[/)?.index,
  tokenizer(src) {
    const m = src.match(/^\$\$([\s\S]+?)\$\$[^\S\n]*(?:\n|$)/) ?? src.match(/^\\\[([\s\S]+?)\\\][^\S\n]*(?:\n|$)/);
    if (m) return { type: "blockFormel", raw: m[0], text: m[1].trim() };
  },
  // data-tex: Rohformel fürs Vorlesen
  renderer: (t) => `<div class="formel" data-tex="${attr(t.text)}">${formel(t.text, true)}</div>\n`,
};

// $…$ bzw. \(…\) im Text. "10 $ und 20 $" bleibt Text: nach dem öffnenden $ kein Leerzeichen, vor dem schließenden auch nicht, danach keine Ziffer.
const inlineFormel: TokenizerAndRendererExtension = {
  name: "inlineFormel",
  level: "inline",
  start: (src) => src.match(/\$|\\\(/)?.index,
  tokenizer(src) {
    const m = src.match(/^\$\$([^$]+?)\$\$/) ?? src.match(/^\$(?=[^\s$])([^$\n]*?[^\s$\\])\$(?!\d)/) ?? src.match(/^\\\(([\s\S]+?)\\\)/);
    if (m) return { type: "inlineFormel", raw: m[0], text: m[1] };
  },
  renderer: (t) => `<span data-tex="${attr(t.text)}">${formel(t.text, false)}</span>`,
};

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9äöüß]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "abschnitt";

/** Kasten-Art eines Absatzes oder Zitats anhand seines Anfangs */
function kasten(text: string): string | null {
  const t = text.replace(/<[^>]+>/g, "").trim();
  if (/^klausurfokus/i.test(t)) return "fokus";
  if (/^(?:⚠|achtung|vorsicht|falle|typischer fehler)/i.test(t)) return "warnung";
  if (/^(?:💡|klausurtipp|tipp|merke|eselsbrücke)/i.test(t)) return "tipp";
  if (/^(?:definition|def\.)/i.test(t)) return "definition";
  if (/^(?:formel|📐)/i.test(t)) return "formel-kasten";
  return null;
}

function neu(ids?: Map<string, number>) {
  const md = new Marked({ gfm: true, breaks: true });
  md.use({
    extensions: [blockFormel, inlineFormel],
    renderer: {
      // Rohes HTML im Text wird nur angezeigt, nicht ausgeführt.
      html: ({ text }) => esc(text),
      // ```grafik-Block: JSON-Beschreibung → SVG-Abbildung (src/lib/grafik.ts)
      code({ text, lang }) {
        if ((lang ?? "").trim() === "grafik") return grafikHtml(leseGrafik(text));
        return `<pre><code>${esc(text)}</code></pre>\n`;
      },
      heading({ tokens, depth }) {
        const inhalt = this.parser.parseInline(tokens);
        if (!ids || depth > 3) return `<h${depth}>${inhalt}</h${depth}>\n`;
        let id = slug(inhalt);
        const n = ids.get(id) ?? 0;
        ids.set(id, n + 1);
        if (n) id += `-${n + 1}`;
        return `<h${depth} id="${id}">${inhalt}</h${depth}>\n`;
      },
      blockquote({ tokens }) {
        const inhalt = this.parser.parse(tokens);
        const k = kasten(inhalt);
        return `<blockquote${k ? ` class="kasten kasten-${k}"` : ""}>${inhalt}</blockquote>\n`;
      },
      paragraph({ tokens }) {
        const inhalt = this.parser.parseInline(tokens);
        const k = kasten(inhalt);
        return k && k !== "fokus" ? `<p class="kasten kasten-${k}">${inhalt}</p>\n` : `<p>${inhalt}</p>\n`;
      },
    },
  });
  return md;
}

/** Markdown als HTML; mit `begriffe` werden Fachbegriffe aus dem Glossar verlinkt (ohne `ohne`, die aktuelle Begriffsseite) */
export function markdown(text: string, begriffe?: Verlinker, ohne?: string) {
  const html = neu(new Map()).parse(text, { async: false }) as string;
  return begriffe ? verlinken(html, begriffe, ohne) : html;
}

/** Kurzer Text (Frage, Antwort, Option) mit Fett/Kursiv, Formeln und Zeilenumbrüchen als HTML */
export function textHtml(text: string, begriffe?: Verlinker) {
  const html = neu().parseInline(text ?? "", { async: false }) as string;
  return begriffe ? verlinken(html, begriffe) : html;
}

export type Abschnitt = { id: string; titel: string; ebene: number; text: string };

/** Überschriften (## und ###) der Zusammenfassung mit den gleichen ids wie in markdown() */
export function abschnitte(text: string): Abschnitt[] {
  const ids = new Map<string, number>();
  const md = neu();
  const out: Abschnitt[] = [];
  let aktuell: Abschnitt | null = null;
  for (const zeile of (text ?? "").split("\n")) {
    const m = zeile.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (m && m[1].length <= 3) {
      const titelHtml = md.parseInline(m[2], { async: false }) as string;
      let id = slug(titelHtml);
      const n = ids.get(id) ?? 0;
      ids.set(id, n + 1);
      if (n) id += `-${n + 1}`;
      aktuell = { id, titel: titelHtml.replace(/<[^>]+>/g, ""), ebene: m[1].length, text: "" };
      out.push(aktuell);
    } else if (aktuell) aktuell.text += zeile + "\n";
  }
  return out;
}
