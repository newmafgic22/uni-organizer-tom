// Grafiken im Lernmaterial: in Markdown als ```grafik-Block mit JSON beschrieben, hier als SVG gezeichnet.
// Die KI beschreibt nur WAS zu sehen ist (Kurven als Formel, Punkte als Schnittpunkte …); Lage, Achsen und Beschriftung
// rechnet dieser Code exakt aus. So stimmen Gleichgewichte, Flächen und Verschiebungen immer mit den Formeln überein.

export type Zahl = number | string; // Zahl oder Bezug auf einen Punkt, z. B. "E.x"

export type Achse = {
  titel: string;
  min?: number;
  max?: number;
  zahlen?: boolean; // Zahlen an der Achse anzeigen
  schritt?: number;
  marken?: { wert: Zahl; text: string }[];
};

export type Kurve = {
  id: string;
  name?: string; // Beschriftung am Kurvenende (Standard: id); "" = keine
  f?: string; // y = f(x), z. B. "10 - 2x"
  x?: number; // senkrechte Linie bei x
  punkte?: [number, number][]; // Streckenzug
  von?: number;
  bis?: number;
  farbe?: number;
  gestrichelt?: boolean;
  dick?: boolean;
  name_pos?: "ende" | "anfang";
};

export type Punkt = {
  name: string;
  x?: Zahl;
  y?: Zahl;
  schnitt?: [string, string];
  nr?: number; // bei mehreren Schnittpunkten (von links gezählt, ab 0)
  auf?: string; // Punkt auf Kurve bei x
  hilfslinien?: boolean;
  xtext?: string; // Beschriftung an der x-Achse
  ytext?: string; // Beschriftung an der y-Achse
  zeigen?: boolean; // Punkt und Namen zeichnen (Standard ja)
  lage?: "o" | "u" | "l" | "r" | "ol" | "or" | "ul" | "ur";
  farbe?: number;
};

export type Flaeche = {
  name?: string;
  polygon?: (Zahl[] | string)[];
  zwischen?: [string | Zahl, string | Zahl];
  von?: Zahl;
  bis?: Zahl;
  farbe?: number;
  text_pos?: [Zahl, Zahl];
};

export type Diagramm = {
  typ: "diagramm";
  x: Achse;
  y: Achse;
  kurven?: Kurve[];
  punkte?: Punkt[];
  flaechen?: Flaeche[];
  pfeile?: { von: [Zahl, Zahl]; nach: [Zahl, Zahl]; text?: string; farbe?: number }[];
  texte?: { x: Zahl; y: Zahl; text: string; farbe?: number }[];
  raster?: boolean;
};

export type Fluss = {
  typ: "fluss";
  knoten: { id: string; text: string; spalte: number; zeile: number; farbe?: number; breit?: boolean }[];
  kanten?: { von: string; nach: string; text?: string; gestrichelt?: boolean; bogen?: number; farbe?: number; beidseitig?: boolean }[];
};

export type Balken = {
  typ: "balken";
  kategorien: string[];
  reihen: { name?: string; werte: number[]; farbe?: number }[];
  y: Achse;
  x?: { titel?: string };
  werte_zeigen?: boolean;
};

export type Folie = { typ: "folie"; bild: string; breite?: number; hoehe?: number; seite?: number; ausschnitt?: number[] };

export type Grafik = (Diagramm | Fluss | Balken | Folie) & {
  titel: string;
  beschreibung: string;
  quelle?: string;
  begriffe?: string[];
  wichtig?: boolean;
};

// ───────────────────────── Formeln ─────────────────────────

type Fn = (x: number) => number;

const FUNKTIONEN: Record<string, (...a: number[]) => number> = {
  sqrt: Math.sqrt, wurzel: Math.sqrt, exp: Math.exp, ln: Math.log, log: Math.log10, lg: Math.log10, abs: Math.abs,
  sin: Math.sin, cos: Math.cos, tan: Math.tan, min: Math.min, max: Math.max,
};
const KONSTANTEN: Record<string, number> = { e: Math.E, pi: Math.PI };

/** Formel in x ("10 - 2x", "0.5*x^2 + 3", "sqrt(x)", "1/x") → Funktion. Wirft bei Fehlern. Kein eval. */
export function formel(text: string): Fn {
  const s = String(text).replace(/\s+/g, "").replace(/·|⋅/g, "*").replace(/−/g, "-").replace(/(\d),(\d)/g, "$1.$2");
  if (!s) throw new Error("leere Formel");
  let i = 0;
  type Knoten = (x: number) => number;
  const fehler = (m: string) => new Error(`Formel „${text}“: ${m}`);

  function summe(): Knoten {
    let a = produkt();
    while (s[i] === "+" || s[i] === "-") {
      const op = s[i++];
      const b = produkt();
      const l = a;
      a = op === "+" ? (x) => l(x) + b(x) : (x) => l(x) - b(x);
    }
    return a;
  }
  function produkt(): Knoten {
    let a = vorzeichen();
    for (;;) {
      if (s[i] === "*" || s[i] === "/") {
        const op = s[i++];
        const b = vorzeichen();
        const l = a;
        a = op === "*" ? (x) => l(x) * b(x) : (x) => l(x) / b(x);
      } else if (i < s.length && /[0-9.a-zA-Z(]/.test(s[i])) {
        // implizites Mal: 2x, 3(x+1), x(x-1)
        const b = potenz();
        const l = a;
        a = (x) => l(x) * b(x);
      } else return a;
    }
  }
  function vorzeichen(): Knoten {
    if (s[i] === "-") {
      i++;
      const a = vorzeichen();
      return (x) => -a(x);
    }
    if (s[i] === "+") {
      i++;
      return vorzeichen();
    }
    return potenz();
  }
  function potenz(): Knoten {
    const basis = atom();
    if (s[i] === "^") {
      i++;
      const exp = vorzeichen(); // rechtsassoziativ, -x^2 = -(x^2)
      return (x) => Math.pow(basis(x), exp(x));
    }
    return basis;
  }
  function atom(): Knoten {
    if (s[i] === "(") {
      i++;
      const a = summe();
      if (s[i] !== ")") throw fehler("Klammer fehlt");
      i++;
      return a;
    }
    const zahl = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i);
    if (zahl && !/^e[a-z(]/i.test(s.slice(i + zahl[1].length))) {
      i += zahl[0].length;
      const v = Number(zahl[0]);
      return () => v;
    }
    const wort = s.slice(i).match(/^[a-zA-Z]+/);
    if (wort) {
      const w = wort[0];
      // längstes bekanntes Wort am Anfang (z. B. "xe" = x·e, "sqrtx" gibt es nicht)
      for (let len = w.length; len > 0; len--) {
        const t = w.slice(0, len).toLowerCase();
        if (t in FUNKTIONEN && s[i + len] === "(") {
          i += len + 1;
          const args = [summe()];
          while (s[i] === ",") {
            i++;
            args.push(summe());
          }
          if (s[i] !== ")") throw fehler("Klammer fehlt");
          i++;
          const fn = FUNKTIONEN[t];
          return (x) => fn(...args.map((a) => a(x)));
        }
      }
      if (w[0] === "x") {
        i += 1;
        return (x) => x;
      }
      for (const [k, v] of Object.entries(KONSTANTEN))
        if (w.toLowerCase().startsWith(k)) {
          i += k.length;
          return () => v;
        }
      throw fehler(`unbekannt: ${w}`);
    }
    throw fehler(`unerwartet: ${s[i] ?? "Ende"}`);
  }
  const f = summe();
  if (i < s.length) throw fehler(`unerwartet: ${s[i]}`);
  return f;
}

// ───────────────────────── Geometrie des Diagramms ─────────────────────────

type K = { def: Kurve; f: Fn | null; senkrecht: number | null; a: number; b: number };

function bereich(a: Achse, fallback: [number, number]): [number, number] {
  const min = Number.isFinite(a.min) ? a.min! : fallback[0];
  const max = Number.isFinite(a.max) ? a.max! : fallback[1];
  if (!(max > min)) throw new Error(`Achse „${a.titel}“: max muss größer als min sein`);
  return [min, max];
}

function streckenzug(p: [number, number][]): Fn {
  const q = [...p].sort((a, b) => a[0] - b[0]);
  return (x) => {
    if (x < q[0][0] || x > q[q.length - 1][0]) return NaN;
    for (let i = 1; i < q.length; i++)
      if (x <= q[i][0]) {
        const [x0, y0] = q[i - 1];
        const [x1, y1] = q[i];
        return x1 === x0 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
      }
    return NaN;
  };
}

/** Alle Nullstellen von g auf [a,b] (Vorzeichenwechsel, dann Bisektion), von links nach rechts */
function nullstellen(g: Fn, a: number, b: number): number[] {
  const n = 2000;
  const out: number[] = [];
  let x0 = a;
  let y0 = g(a);
  if (Math.abs(y0) < 1e-12) out.push(a);
  for (let k = 1; k <= n; k++) {
    const x1 = a + ((b - a) * k) / n;
    const y1 = g(x1);
    if (Number.isFinite(y0) && Number.isFinite(y1)) {
      if (Math.abs(y1) < 1e-12) {
        if (!out.length || Math.abs(out[out.length - 1] - x1) > (b - a) / n) out.push(x1);
      } else if (y0 * y1 < 0 && Math.abs(y0) > 1e-12) {
        let lo = x0, hi = x1, glo = y0;
        for (let it = 0; it < 80; it++) {
          const m = (lo + hi) / 2;
          const gm = g(m);
          if (glo * gm <= 0) hi = m;
          else {
            lo = m;
            glo = gm;
          }
        }
        const r = (lo + hi) / 2;
        // Polstelle (z. B. 1/x) ist kein Schnittpunkt
        if (Math.abs(g(r)) < 1e-6 * (1 + Math.abs(g(x0)) + Math.abs(g(x1)))) out.push(r);
      }
    }
    x0 = x1;
    y0 = y1;
  }
  return out;
}

class Rechner {
  kurven = new Map<string, K>();
  punkte = new Map<string, [number, number]>();
  constructor(d: Diagramm, xb: [number, number]) {
    for (const k of d.kurven ?? []) {
      if (!k?.id) throw new Error("Kurve ohne id");
      if (this.kurven.has(k.id)) throw new Error(`Kurve „${k.id}“ doppelt`);
      const a = Number.isFinite(k.von) ? k.von! : xb[0];
      const b = Number.isFinite(k.bis) ? k.bis! : xb[1];
      if (typeof k.x === "number") this.kurven.set(k.id, { def: k, f: null, senkrecht: k.x, a, b });
      else if (typeof k.f === "string") this.kurven.set(k.id, { def: k, f: formel(k.f), senkrecht: null, a, b });
      else if (Array.isArray(k.punkte) && k.punkte.length >= 2) {
        if (k.punkte.some((p) => !Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite))) throw new Error(`Kurve „${k.id}“: Punkte ungültig`);
        const xs = k.punkte.map((p) => p[0]);
        this.kurven.set(k.id, { def: k, f: streckenzug(k.punkte), senkrecht: null, a: Math.max(a, Math.min(...xs)), b: Math.min(b, Math.max(...xs)) });
      } else throw new Error(`Kurve „${k.id}“ braucht f, x oder punkte`);
    }
    for (const p of d.punkte ?? []) this.punkte.set(p.name, this.punkt(p));
  }
  kurve(id: string): K {
    const k = this.kurven.get(id);
    if (!k) throw new Error(`Kurve „${id}“ gibt es nicht`);
    return k;
  }
  /** Wert einer Kurve bei x (NaN außerhalb ihres Bereichs) */
  bei(id: string, x: number) {
    const k = this.kurve(id);
    if (k.senkrecht !== null) throw new Error(`„${id}“ ist senkrecht`);
    if (x < k.a - 1e-9 || x > k.b + 1e-9) return NaN;
    return k.f!(x);
  }
  zahl(v: Zahl | undefined, was: string): number {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string") {
      const m = v.trim().match(/^([^.]+)\.(x|y)$/);
      if (m) {
        const p = this.punkte.get(m[1]);
        if (!p) throw new Error(`${was}: Punkt „${m[1]}“ unbekannt (Punkte vorher definieren)`);
        return m[2] === "x" ? p[0] : p[1];
      }
      const n = Number(v.replace(",", "."));
      if (v.trim() && Number.isFinite(n)) return n;
    }
    throw new Error(`${was}: „${v}“ ist keine Zahl`);
  }
  punkt(p: Punkt): [number, number] {
    if (!p?.name) throw new Error("Punkt ohne Namen");
    if (p.schnitt) {
      const [a, b] = p.schnitt.map((id) => this.kurve(id));
      const nr = p.nr ?? 0;
      if (a.senkrecht !== null && b.senkrecht !== null) throw new Error(`Punkt ${p.name}: zwei senkrechte Linien schneiden sich nicht`);
      if (a.senkrecht !== null || b.senkrecht !== null) {
        const s = a.senkrecht !== null ? a : b;
        const o = s === a ? b : a;
        const y = this.bei(o.def.id, s.senkrecht!);
        if (!Number.isFinite(y)) throw new Error(`Punkt ${p.name}: kein Schnittpunkt von ${p.schnitt.join(" und ")}`);
        return [s.senkrecht!, y];
      }
      const lo = Math.max(a.a, b.a);
      const hi = Math.min(a.b, b.b);
      const xs = hi > lo ? nullstellen((x) => a.f!(x) - b.f!(x), lo, hi) : [];
      if (xs.length <= nr) throw new Error(`Punkt ${p.name}: kein Schnittpunkt von ${p.schnitt.join(" und ")} im Bereich`);
      const x = xs[nr];
      return [x, a.f!(x)];
    }
    if (p.auf) {
      const x = this.zahl(p.x, `Punkt ${p.name}`);
      const y = this.bei(p.auf, x);
      if (!Number.isFinite(y)) throw new Error(`Punkt ${p.name}: ${p.auf} ist bei x=${x} nicht definiert`);
      return [x, y];
    }
    return [this.zahl(p.x, `Punkt ${p.name}`), this.zahl(p.y, `Punkt ${p.name}`)];
  }
  /** Koordinatenpaar oder Punktname */
  xy(v: Zahl[] | string, was: string): [number, number] {
    if (typeof v === "string") {
      const p = this.punkte.get(v);
      if (!p) throw new Error(`${was}: Punkt „${v}“ unbekannt`);
      return p;
    }
    if (!Array.isArray(v) || v.length !== 2) throw new Error(`${was}: [x, y] erwartet`);
    return [this.zahl(v[0], was), this.zahl(v[1], was)];
  }
  /** y-Wert für "zwischen": Kurven-id, Zahl oder "E.y" */
  grenze(v: string | Zahl, x: number, was: string) {
    if (typeof v === "string" && this.kurven.has(v)) return this.bei(v, x);
    return this.zahl(v, was);
  }
}

// ───────────────────────── SVG ─────────────────────────

const esc = (s: string) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const r1 = (n: number) => Math.round(n * 10) / 10;
const farbNr = (n?: number) => (Number.isInteger(n) && n! >= 1 && n! <= 5 ? n! : 1);

/** Beschriftung mit einfachen Indizes/Hochzahlen: N_1, N_{neu}, P^*, Q^{max} */
export function beschriftung(text: string): string {
  const s = String(text ?? "");
  let out = "";
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if ((c === "_" || c === "^") && i + 1 < s.length) {
      let inhalt: string;
      if (s[i + 1] === "{") {
        const e = s.indexOf("}", i + 2);
        inhalt = s.slice(i + 2, e < 0 ? s.length : e);
        i = e < 0 ? s.length : e + 1;
      } else {
        inhalt = s[i + 1];
        i += 2;
      }
      const dy = c === "_" ? "0.35em" : "-0.55em";
      out += `<tspan class="g-klein" dy="${dy}">${esc(inhalt)}</tspan><tspan dy="${c === "_" ? "-0.35em" : "0.55em"}">​</tspan>`;
      continue;
    }
    out += esc(c);
    i++;
  }
  return out;
}
/** ungefähre Textbreite in px bei Schriftgröße 13 */
const breite = (t: string, gr = 13) => String(t).replace(/[_^{}]/g, "").length * gr * 0.58;

function schoeneSchritte(min: number, max: number, ziel = 6) {
  const roh = (max - min) / ziel;
  const p = Math.pow(10, Math.floor(Math.log10(roh)));
  const m = roh / p;
  const schritt = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p;
  return schritt;
}
const zahlText = (n: number) => {
  const r = Math.round(n * 1e6) / 1e6;
  return String(r).replace("-", "−").replace(".", ",");
};

const STIL = `
.g-achse{stroke:#4d5466;stroke-width:1.4;fill:none}
.g-pfeilspitze-achse{fill:#4d5466}
.g-raster{stroke:#e3e6ec;stroke-width:1}
.g-hilf{stroke:#9aa2b1;stroke-width:1;stroke-dasharray:4 3;fill:none}
.g-text{fill:#333949;font:13px system-ui,-apple-system,"Segoe UI",sans-serif}
.g-klein{font-size:10px}
.g-zahl{fill:#6b7385;font:11px system-ui,-apple-system,"Segoe UI",sans-serif}
.g-kurve{fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.g-gestrichelt{stroke-dasharray:7 5}
.g-dick{stroke-width:3.4}
.g-box{stroke-width:1.6}
.g-pfeil{stroke-width:1.8;fill:none}
.g-hg{fill:#ffffff}
.g-f1{stroke:#4f46e5;color:#4f46e5}.g-t1{fill:#4338ca}.g-a1{fill:#6366f1;fill-opacity:.18}.g-b1{fill:#eef2ff;stroke:#6366f1}
.g-f2{stroke:#e8590c;color:#e8590c}.g-t2{fill:#c2410c}.g-a2{fill:#f97316;fill-opacity:.2}.g-b2{fill:#fff3e8;stroke:#f97316}
.g-f3{stroke:#059669;color:#059669}.g-t3{fill:#047857}.g-a3{fill:#10b981;fill-opacity:.2}.g-b3{fill:#ecfdf5;stroke:#10b981}
.g-f4{stroke:#db2777;color:#db2777}.g-t4{fill:#be185d}.g-a4{fill:#ec4899;fill-opacity:.18}.g-b4{fill:#fdf2f8;stroke:#ec4899}
.g-f5{stroke:#6b7385;color:#6b7385}.g-t5{fill:#4d5466}.g-a5{fill:#9aa2b1;fill-opacity:.25}.g-b5{fill:#f6f7f9;stroke:#9aa2b1}
.g-punkt{stroke:#ffffff;stroke-width:1.5}
`;

/** Pfeilspitzen (eine je Farbe, damit die Spitze die Linienfarbe hat) */
function pfeilDefs(id: string) {
  let s = `<marker id="${id}-achse" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z" class="g-pfeilspitze-achse"/></marker>`;
  for (let n = 1; n <= 5; n++)
    s += `<marker id="${id}-p${n}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z" class="g-spitze g-t${n}"/></marker>`;
  return `<defs>${s}</defs>`;
}

let zaehler = 0;
const neueId = () => `g${(++zaehler).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function svgRahmen(w: number, h: number, inhalt: string, titel: string, eigenstaendig: boolean, id: string, x0 = 0, y0 = 0) {
  const stil = eigenstaendig ? `<style>${STIL}</style><rect x="${r1(x0)}" y="${r1(y0)}" width="${r1(w)}" height="${r1(h)}" class="g-hg"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${r1(x0)} ${r1(y0)} ${r1(w)} ${r1(h)}" width="${Math.round(w)}" height="${Math.round(h)}" role="img" aria-label="${esc(titel)}" class="grafik-svg">${stil}${pfeilDefs(id)}${inhalt}</svg>`;
}

function diagrammSvg(d: Diagramm, titel: string, eigenstaendig: boolean): string {
  if (!d.x?.titel || !d.y?.titel) throw new Error("Beide Achsen brauchen einen Titel");
  const xb = bereich(d.x, [0, 10]);
  const yb = bereich(d.y, [0, 10]);
  const R = new Rechner(d, xb);
  const id = neueId();
  const W = 520, H = 360;
  const L = 52, Rr = 64, T = 30, B = 44;
  const px = (x: number) => L + ((x - xb[0]) / (xb[1] - xb[0])) * (W - L - Rr);
  const py = (y: number) => H - B - ((y - yb[0]) / (yb[1] - yb[0])) * (H - T - B);
  const innen = (x: number, y: number) => x >= xb[0] - 1e-9 && x <= xb[1] + 1e-9 && y >= yb[0] - 1e-9 && y <= yb[1] + 1e-9;
  // Achsen: durch den Ursprung, wenn er im Bild liegt (Mathe), sonst am Rand (VWL)
  const ax0 = xb[0] <= 0 && xb[1] >= 0 ? 0 : xb[0];
  const ay0 = yb[0] <= 0 && yb[1] >= 0 ? 0 : yb[0];
  const s = `<clipPath id="${id}-clip"><rect x="${L}" y="${T - 6}" width="${W - L - Rr + 6}" height="${H - T - B + 6}"/></clipPath>`;
  const unten: string[] = [];
  const oben: string[] = [];

  // Raster und Zahlen (Zahlen werden am Ende gesetzt, außer wo eine eigene Achsenbeschriftung steht)
  const zahlenX: { pos: number; text: string }[] = [];
  const zahlenY: { pos: number; text: string }[] = [];
  const xs = d.x.zahlen ? (d.x.schritt ?? schoeneSchritte(xb[0], xb[1])) : 0;
  const ys = d.y.zahlen ? (d.y.schritt ?? schoeneSchritte(yb[0], yb[1])) : 0;
  if (xs > 0)
    for (let v = Math.ceil(xb[0] / xs) * xs; v <= xb[1] + 1e-9; v += xs) {
      if (Math.abs(v - ax0) < 1e-9 && ay0 === 0 && ax0 === 0) continue;
      if (d.raster) unten.push(`<line x1="${r1(px(v))}" y1="${T}" x2="${r1(px(v))}" y2="${H - B}" class="g-raster"/>`);
      unten.push(`<line x1="${r1(px(v))}" y1="${r1(py(ay0) - 3)}" x2="${r1(px(v))}" y2="${r1(py(ay0) + 3)}" class="g-achse"/>`);
      zahlenX.push({ pos: px(v), text: zahlText(v) });
    }
  if (ys > 0)
    for (let v = Math.ceil(yb[0] / ys) * ys; v <= yb[1] + 1e-9; v += ys) {
      if (Math.abs(v - ay0) < 1e-9 && ay0 === 0 && ax0 === 0) continue;
      if (d.raster) unten.push(`<line x1="${L}" y1="${r1(py(v))}" x2="${W - Rr}" y2="${r1(py(v))}" class="g-raster"/>`);
      unten.push(`<line x1="${r1(px(ax0) - 3)}" y1="${r1(py(v))}" x2="${r1(px(ax0) + 3)}" y2="${r1(py(v))}" class="g-achse"/>`);
      zahlenY.push({ pos: py(v), text: zahlText(v) });
    }
  if (ax0 === 0 && ay0 === 0 && (xs > 0 || ys > 0)) oben.push(`<text x="${r1(px(0) - 6)}" y="${r1(py(0) + 15)}" text-anchor="end" class="g-zahl">0</text>`);

  // Flächen
  for (const [n, f] of (d.flaechen ?? []).entries()) {
    const was = `Fläche ${f.name ?? n + 1}`;
    let pts: [number, number][] = [];
    if (f.polygon) {
      if (f.polygon.length < 3) throw new Error(`${was}: mindestens 3 Ecken`);
      pts = f.polygon.map((p) => R.xy(p, was));
    } else if (f.zwischen) {
      const a = R.zahl(f.von ?? xb[0], was);
      const b = R.zahl(f.bis ?? xb[1], was);
      if (!(b > a)) throw new Error(`${was}: bis muss größer als von sein`);
      const o: [number, number][] = [];
      const u: [number, number][] = [];
      for (let k = 0; k <= 120; k++) {
        const x = a + ((b - a) * k) / 120;
        const y1 = R.grenze(f.zwischen[0], x, was);
        const y2 = R.grenze(f.zwischen[1], x, was);
        if (!Number.isFinite(y1) || !Number.isFinite(y2)) throw new Error(`${was}: Kurve bei x=${zahlText(x)} nicht definiert`);
        o.push([x, y1]);
        u.push([x, y2]);
      }
      pts = [...o, ...u.reverse()];
    } else throw new Error(`${was}: polygon oder zwischen fehlt`);
    const c = farbNr(f.farbe ?? n + 2);
    unten.push(`<path d="${pts.map(([x, y], k) => `${k ? "L" : "M"}${r1(px(x))} ${r1(py(y))}`).join(" ")} Z" class="g-a${c}" clip-path="url(#${id}-clip)"/>`);
    if (f.name) {
      const [tx, ty] = f.text_pos ? [R.zahl(f.text_pos[0], was), R.zahl(f.text_pos[1], was)] : [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
      oben.push(`<text x="${r1(px(tx))}" y="${r1(py(ty) + 4)}" text-anchor="middle" class="g-text g-t${c}" font-weight="600">${beschriftung(f.name)}</text>`);
    }
  }

  // Kurven
  const namen: { x: number; y: number; text: string; c: number }[] = [];
  for (const [n, k] of [...R.kurven.values()].entries()) {
    const c = farbNr(k.def.farbe ?? n + 1);
    const klasse = `g-kurve g-f${c}${k.def.gestrichelt ? " g-gestrichelt" : ""}${k.def.dick ? " g-dick" : ""}`;
    const name = k.def.name ?? k.def.id;
    if (k.senkrecht !== null) {
      const x = k.senkrecht;
      if (x < xb[0] || x > xb[1]) throw new Error(`Kurve ${k.def.id}: x=${x} liegt außerhalb der Achse`);
      unten.push(`<line x1="${r1(px(x))}" y1="${T - 4}" x2="${r1(px(x))}" y2="${H - B}" class="${klasse}"/>`);
      if (name) namen.push({ x: px(x) + 5, y: T + 6, text: name, c });
      continue;
    }
    const a = Math.max(k.a, xb[0]);
    const b = Math.min(k.b, xb[1]);
    if (!(b > a)) throw new Error(`Kurve ${k.def.id} liegt außerhalb des Bildes`);
    const teile: [number, number][][] = [];
    let aktuell: [number, number][] = [];
    const N = k.def.punkte ? 0 : 400;
    const xsK = k.def.punkte ? [...k.def.punkte.map((p) => p[0]).filter((x) => x >= a && x <= b), a, b].sort((p, q) => p - q) : Array.from({ length: N + 1 }, (_, j) => a + ((b - a) * j) / N);
    const spanne = yb[1] - yb[0];
    for (const x of xsK) {
      const y = k.f!(x);
      if (!Number.isFinite(y) || y > yb[1] + 3 * spanne || y < yb[0] - 3 * spanne) {
        if (aktuell.length > 1) teile.push(aktuell);
        aktuell = [];
        continue;
      }
      aktuell.push([x, y]);
    }
    if (aktuell.length > 1) teile.push(aktuell);
    if (!teile.length) throw new Error(`Kurve ${k.def.id} ist im Bild nicht zu sehen`);
    for (const t of teile) unten.push(`<path d="${t.map(([x, y], j) => `${j ? "L" : "M"}${r1(px(x))} ${r1(py(y))}`).join(" ")}" class="${klasse}" clip-path="url(#${id}-clip)"/>`);
    if (name) {
      // Name dort, wo die Kurve das Bild verlässt (am Ende bzw. Anfang)
      const sichtbar = teile.flat().filter(([x, y]) => innen(x, y));
      if (sichtbar.length) {
        const [ex, ey] = k.def.name_pos === "anfang" ? sichtbar[0] : sichtbar[sichtbar.length - 1];
        namen.push({ x: px(ex) + (k.def.name_pos === "anfang" ? -6 : 6), y: py(ey) + (py(ey) < T + 10 ? 12 : py(ey) > H - B - 14 ? -10 : 4), text: name, c });
      }
    }
  }
  // Kurvennamen nicht übereinander
  namen.sort((p, q) => p.y - q.y);
  for (let j = 1; j < namen.length; j++) if (Math.abs(namen[j].x - namen[j - 1].x) < 40 && namen[j].y - namen[j - 1].y < 15) namen[j].y = namen[j - 1].y + 15;
  for (const nm of namen) oben.push(`<text x="${r1(nm.x)}" y="${r1(nm.y)}" class="g-text g-t${nm.c}" font-weight="600">${beschriftung(nm.text)}</text>`);

  // Pfeile (z. B. Verschiebung einer Kurve)
  for (const p of d.pfeile ?? []) {
    const c = farbNr(p.farbe ?? 5);
    const [x1, y1] = [R.zahl(p.von?.[0], "Pfeil"), R.zahl(p.von?.[1], "Pfeil")];
    const [x2, y2] = [R.zahl(p.nach?.[0], "Pfeil"), R.zahl(p.nach?.[1], "Pfeil")];
    oben.push(`<line x1="${r1(px(x1))}" y1="${r1(py(y1))}" x2="${r1(px(x2))}" y2="${r1(py(y2))}" class="g-pfeil g-f${c}" marker-end="url(#${id}-p${c})"/>`);
    if (p.text) oben.push(`<text x="${r1((px(x1) + px(x2)) / 2 + 6)}" y="${r1((py(y1) + py(y2)) / 2 - 6)}" class="g-text g-t${c}">${beschriftung(p.text)}</text>`);
  }

  // Punkte mit Hilfslinien
  const achsTexteX: { x: number; text: string }[] = [];
  const achsTexteY: { y: number; text: string }[] = [];
  for (const p of d.punkte ?? []) {
    const [x, y] = R.punkte.get(p.name)!;
    if (!innen(x, y)) throw new Error(`Punkt ${p.name} (${zahlText(x)} | ${zahlText(y)}) liegt außerhalb des Bildes`);
    if (p.hilfslinien) unten.push(`<polyline points="${r1(px(ax0))},${r1(py(y))} ${r1(px(x))},${r1(py(y))} ${r1(px(x))},${r1(py(ay0))}" class="g-hilf"/>`);
    if (p.xtext) achsTexteX.push({ x: px(x), text: p.xtext });
    if (p.ytext) achsTexteY.push({ y: py(y), text: p.ytext });
    if (p.zeigen !== false) {
      const c = farbNr(p.farbe ?? 5);
      oben.push(`<circle cx="${r1(px(x))}" cy="${r1(py(y))}" r="4.2" class="g-punkt g-t${c}"/>`);
      const lage = p.lage ?? "or";
      const dx = lage.includes("l") ? -8 : lage.includes("r") ? 8 : 0;
      const dy = lage.includes("o") ? -8 : lage.includes("u") ? 17 : 4;
      const anker = dx < 0 ? "end" : dx > 0 ? "start" : "middle";
      oben.push(`<text x="${r1(px(x) + dx)}" y="${r1(py(y) + dy)}" text-anchor="${anker}" class="g-text" font-weight="600">${beschriftung(p.name)}</text>`);
    }
  }
  for (const m of d.x.marken ?? []) achsTexteX.push({ x: px(R.zahl(m.wert, "Achsenmarke")), text: m.text });
  for (const m of d.y.marken ?? []) achsTexteY.push({ y: py(R.zahl(m.wert, "Achsenmarke")), text: m.text });
  const nah = (a: number, b: number) => Math.abs(a - b) < 12;
  for (const a of achsTexteX) {
    const statt = zahlenX.some((z) => nah(z.pos, a.x));
    unten.push(`<line x1="${r1(a.x)}" y1="${r1(py(ay0) - 3)}" x2="${r1(a.x)}" y2="${r1(py(ay0) + 3)}" class="g-achse"/>`);
    oben.push(`<text x="${r1(a.x)}" y="${r1(py(ay0) + (xs > 0 && !statt ? 30 : 17))}" text-anchor="middle" class="g-text">${beschriftung(a.text)}</text>`);
  }
  for (const a of achsTexteY) {
    const statt = zahlenY.some((z) => nah(z.pos, a.y));
    unten.push(`<line x1="${r1(px(ax0) - 3)}" y1="${r1(a.y)}" x2="${r1(px(ax0) + 3)}" y2="${r1(a.y)}" class="g-achse"/>`);
    oben.push(`<text x="${r1(px(ax0) - (ys > 0 && !statt ? 26 : 7))}" y="${r1(a.y + 4)}" text-anchor="end" class="g-text">${beschriftung(a.text)}</text>`);
  }
  for (const z of zahlenX) if (!achsTexteX.some((a) => nah(a.x, z.pos))) oben.push(`<text x="${r1(z.pos)}" y="${r1(py(ay0) + 16)}" text-anchor="middle" class="g-zahl">${z.text}</text>`);
  for (const z of zahlenY) if (!achsTexteY.some((a) => nah(a.y, z.pos))) oben.push(`<text x="${r1(px(ax0) - 7)}" y="${r1(z.pos + 4)}" text-anchor="end" class="g-zahl">${z.text}</text>`);

  // Texte
  for (const t of d.texte ?? []) {
    const c = t.farbe ? ` g-t${farbNr(t.farbe)}` : "";
    oben.push(`<text x="${r1(px(R.zahl(t.x, "Text")))}" y="${r1(py(R.zahl(t.y, "Text")))}" text-anchor="middle" class="g-text${c}">${beschriftung(t.text)}</text>`);
  }

  // Achsen mit Pfeil und Titel
  const achsen =
    `<line x1="${L - 4}" y1="${r1(py(ay0))}" x2="${W - Rr + 22}" y2="${r1(py(ay0))}" class="g-achse" marker-end="url(#${id}-achse)"/>` +
    `<line x1="${r1(px(ax0))}" y1="${H - B + 4}" x2="${r1(px(ax0))}" y2="${T - 18}" class="g-achse" marker-end="url(#${id}-achse)"/>` +
    `<text x="${W - Rr + 22}" y="${r1(py(ay0) + (xs > 0 && ay0 === yb[0] ? 30 : 18))}" text-anchor="end" class="g-text" font-weight="600">${beschriftung(d.x.titel)}</text>` +
    `<text x="${r1(px(ax0) + 8)}" y="${T - 10}" class="g-text" font-weight="600">${beschriftung(d.y.titel)}</text>`;
  return svgRahmen(W, H, s + unten.join("") + achsen + oben.join(""), titel, eigenstaendig, id);
}

/** Text in Zeilen umbrechen (ca. max Zeichen je Zeile) */
function umbrechen(text: string, max: number): string[] {
  const zeilen: string[] = [];
  for (const absatz of String(text).split(/\n/)) {
    let z = "";
    for (const w of absatz.split(/\s+/).filter(Boolean)) {
      if (z && (z + " " + w).length > max) {
        zeilen.push(z);
        z = w;
      } else z = z ? `${z} ${w}` : w;
    }
    zeilen.push(z);
  }
  return zeilen;
}

function flussSvg(d: Fluss, titel: string, eigenstaendig: boolean): string {
  if (!Array.isArray(d.knoten) || d.knoten.length < 2) throw new Error("Fluss: mindestens 2 Knoten");
  const id = neueId();
  const spalten = Math.max(...d.knoten.map((k) => k.spalte)) + 1;
  const zeilen = Math.max(...d.knoten.map((k) => k.zeile)) + 1;
  if (d.knoten.some((k) => !Number.isInteger(k.spalte) || !Number.isInteger(k.zeile) || k.spalte < 0 || k.zeile < 0)) throw new Error("Fluss: spalte/zeile müssen ganze Zahlen ab 0 sein");
  if (spalten > 5 || zeilen > 7) throw new Error("Fluss: höchstens 5 Spalten und 7 Zeilen");
  const ids = new Set<string>();
  for (const k of d.knoten) {
    if (!k.id || ids.has(k.id)) throw new Error(`Fluss: Knoten-id „${k.id}“ fehlt oder doppelt`);
    ids.add(k.id);
  }
  const belegt = new Set(d.knoten.map((k) => `${k.spalte}/${k.zeile}`));
  if (belegt.size !== d.knoten.length) throw new Error("Fluss: zwei Knoten an derselben Stelle");
  const W = Math.max(360, Math.min(640, spalten * 190));
  const zellB = W / spalten;
  const boxB = Math.min(170, zellB - 34);
  const zeichen = Math.max(10, Math.floor(boxB / 7.4));
  const boxen = new Map<string, { cx: number; cy: number; w: number; h: number; zeilen: string[]; c: number }>();
  const zeilenH: number[] = Array(zeilen).fill(0);
  for (const k of d.knoten) {
    const w = k.breit ? Math.min(W - 20, boxB * 2 + 34) : boxB;
    const z = umbrechen(k.text, k.breit ? zeichen * 2 : zeichen);
    const h = 18 + z.length * 16;
    zeilenH[k.zeile] = Math.max(zeilenH[k.zeile], h);
    boxen.set(k.id, { cx: 0, cy: 0, w, h, zeilen: z, c: farbNr(k.farbe ?? 1) });
  }
  const abstand = (d.kanten ?? []).some((k) => k.text) ? 74 : 54;
  const ys: number[] = [];
  let y = 16;
  for (let r = 0; r < zeilen; r++) {
    ys.push(y + zeilenH[r] / 2);
    y += zeilenH[r] + abstand;
  }
  for (const k of d.knoten) {
    const b = boxen.get(k.id)!;
    b.cx = k.breit ? W / 2 : zellB * (k.spalte + 0.5);
    b.cy = ys[k.zeile];
  }
  // Randpunkt einer Box in Richtung (dx,dy)
  const rand = (b: { cx: number; cy: number; w: number; h: number }, dx: number, dy: number): [number, number] => {
    const sx = dx === 0 ? Infinity : (b.w / 2 + 3) / Math.abs(dx);
    const sy = dy === 0 ? Infinity : (b.h / 2 + 3) / Math.abs(dy);
    const t = Math.min(sx, sy);
    return [b.cx + dx * t, b.cy + dy * t];
  };
  const teile: string[] = [];
  const texte: string[] = [];
  // mehrere Kanten zwischen denselben Knoten (Kreislauf: Güter hin, Geld zurück) automatisch auseinanderbiegen.
  // Gegenläufige Kanten landen mit gleichem Vorzeichen auf verschiedenen Seiten (die Normale dreht sich mit der Richtung).
  const paare = new Map<string, number>();
  for (const k of d.kanten ?? []) {
    const key = [k.von, k.nach].sort().join("|");
    paare.set(key, (paare.get(key) ?? 0) + 1);
  }
  const gezaehlt = new Map<string, number>();
  // Ausdehnung (Bögen und Beschriftungen können über die Kästen hinausragen)
  let minX = 0, minY = 0, maxX = W, maxY = 0;
  for (const b of boxen.values()) maxY = Math.max(maxY, b.cy + b.h / 2 + 16);
  const ausdehnen = (x: number, y: number) => {
    minX = Math.min(minX, x - 8);
    maxX = Math.max(maxX, x + 8);
    minY = Math.min(minY, y - 8);
    maxY = Math.max(maxY, y + 8);
  };
  for (const k of d.kanten ?? []) {
    const a = boxen.get(k.von);
    const b = boxen.get(k.nach);
    if (!a || !b) throw new Error(`Fluss: Kante ${k.von} → ${k.nach} verweist auf unbekannten Knoten`);
    if (a === b) throw new Error("Fluss: Kante auf sich selbst");
    const key = [k.von, k.nach].sort().join("|");
    const nr = gezaehlt.get(key) ?? 0;
    gezaehlt.set(key, nr + 1);
    // Versatz bezogen auf die Richtung „alphabetisch kleinerer Knoten → größerer“: +, −, ++, −−
    const kanonisch = k.von < k.nach ? 1 : -1;
    const auto = paare.get(key)! > 1 ? (nr % 2 ? -1 : 1) * 0.28 * (1 + Math.floor(nr / 2)) * kanonisch : 0;
    const bogen = typeof k.bogen === "number" ? Math.max(-0.8, Math.min(0.8, k.bogen)) : auto;
    const dx = b.cx - a.cx, dy = b.cy - a.cy;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len, ny = dx / len;
    const versatz = bogen * Math.min(len, 170);
    const mx = (a.cx + b.cx) / 2 + nx * versatz, my = (a.cy + b.cy) / 2 + ny * versatz;
    const [x1, y1] = rand(a, mx - a.cx, my - a.cy);
    const [x2, y2] = rand(b, mx - b.cx, my - b.cy);
    const c = farbNr(k.farbe ?? 5);
    const klasse = `g-pfeil g-f${c}${k.gestrichelt ? " g-gestrichelt" : ""}`;
    const pfad = bogen ? `M${r1(x1)} ${r1(y1)} Q${r1(2 * mx - (x1 + x2) / 2)} ${r1(2 * my - (y1 + y2) / 2)} ${r1(x2)} ${r1(y2)}` : `M${r1(x1)} ${r1(y1)} L${r1(x2)} ${r1(y2)}`;
    if (bogen) ausdehnen(mx, my);
    teile.push(`<path d="${pfad}" class="${klasse}" marker-end="url(#${id}-p${c})"${k.beidseitig ? ` marker-start="url(#${id}-p${c})"` : ""}/>`);
    if (k.text) {
      const tx = bogen ? mx : (x1 + x2) / 2;
      const ty = bogen ? my : (y1 + y2) / 2;
      const z = umbrechen(k.text, 22);
      const bw = Math.max(...z.map((t) => breite(t, 12))) + 10;
      const bh = z.length * 14 + 4;
      ausdehnen(tx - bw / 2, ty - bh / 2);
      ausdehnen(tx + bw / 2, ty + bh / 2);
      texte.push(`<rect x="${r1(tx - bw / 2)}" y="${r1(ty - bh / 2)}" width="${r1(bw)}" height="${bh}" rx="4" class="g-hg g-texthg"/>`);
      z.forEach((t, j) => texte.push(`<text x="${r1(tx)}" y="${r1(ty - bh / 2 + 13 + j * 14)}" text-anchor="middle" class="g-text g-t${c}" style="font-size:12px">${beschriftung(t)}</text>`));
    }
  }
  const boxSvg = [...boxen.values()]
    .map((b) => {
      const t = b.zeilen.map((z, j) => `<text x="${r1(b.cx)}" y="${r1(b.cy - (b.zeilen.length * 16) / 2 + 12 + j * 16)}" text-anchor="middle" class="g-text" font-weight="600">${beschriftung(z)}</text>`).join("");
      return `<rect x="${r1(b.cx - b.w / 2)}" y="${r1(b.cy - b.h / 2)}" width="${r1(b.w)}" height="${r1(b.h)}" rx="10" class="g-box g-b${b.c}"/>${t}`;
    })
    .join("");
  return svgRahmen(maxX - minX, maxY - minY + 8, teile.join("") + boxSvg + texte.join(""), titel, eigenstaendig, id, minX, minY - 8);
}

function balkenSvg(d: Balken, titel: string, eigenstaendig: boolean): string {
  if (!Array.isArray(d.kategorien) || !d.kategorien.length || !Array.isArray(d.reihen) || !d.reihen.length) throw new Error("Balken: kategorien und reihen nötig");
  if (!d.y?.titel) throw new Error("Balken: y-Achse braucht einen Titel");
  for (const r of d.reihen) if (!Array.isArray(r.werte) || r.werte.length !== d.kategorien.length || !r.werte.every(Number.isFinite)) throw new Error("Balken: jede Reihe braucht so viele Zahlen wie Kategorien");
  const id = neueId();
  const alle = d.reihen.flatMap((r) => r.werte);
  const yb: [number, number] = [Math.min(0, d.y.min ?? Math.min(...alle)), d.y.max ?? (Math.max(...alle) * 1.1 || 1)];
  const W = 520, H = 340, L = 56, Rr = 16, T = 30, B = d.x?.titel ? 64 : 46;
  const py = (y: number) => H - B - ((y - yb[0]) / (yb[1] - yb[0])) * (H - T - B);
  const schritt = d.y.schritt ?? schoeneSchritte(yb[0], yb[1], 5);
  let s = "";
  for (let v = Math.ceil(yb[0] / schritt) * schritt; v <= yb[1] + 1e-9; v += schritt) {
    s += `<line x1="${L}" y1="${r1(py(v))}" x2="${W - Rr}" y2="${r1(py(v))}" class="g-raster"/><text x="${L - 6}" y="${r1(py(v) + 4)}" text-anchor="end" class="g-zahl">${zahlText(v)}</text>`;
  }
  const gruppe = (W - L - Rr) / d.kategorien.length;
  const bw = Math.min(46, (gruppe * 0.7) / d.reihen.length);
  d.kategorien.forEach((k, i) => {
    const mitte = L + gruppe * (i + 0.5);
    d.reihen.forEach((r, j) => {
      const v = r.werte[i];
      const x = mitte - (bw * d.reihen.length) / 2 + j * bw;
      const y0 = py(Math.max(0, v)), y1 = py(Math.min(0, v));
      const c = farbNr(r.farbe ?? j + 1);
      s += `<rect x="${r1(x + 1)}" y="${r1(y0)}" width="${r1(bw - 2)}" height="${r1(Math.max(1, y1 - y0))}" rx="3" class="g-a${c} g-f${c}" style="fill-opacity:.85"/>`;
      if (d.werte_zeigen !== false) s += `<text x="${r1(x + bw / 2)}" y="${r1(y0 - 5)}" text-anchor="middle" class="g-zahl">${zahlText(v)}</text>`;
    });
    umbrechen(k, Math.max(6, Math.floor(gruppe / 7))).slice(0, 2).forEach((z, j) => (s += `<text x="${r1(mitte)}" y="${r1(H - B + 16 + j * 14)}" text-anchor="middle" class="g-text" style="font-size:12px">${beschriftung(z)}</text>`));
  });
  s += `<line x1="${L}" y1="${r1(py(0))}" x2="${W - Rr}" y2="${r1(py(0))}" class="g-achse"/>`;
  s += `<text x="${L - 6}" y="${T - 12}" class="g-text" font-weight="600">${beschriftung(d.y.titel)}</text>`;
  if (d.x?.titel) s += `<text x="${(L + W - Rr) / 2}" y="${H - 10}" text-anchor="middle" class="g-text" font-weight="600">${beschriftung(d.x.titel)}</text>`;
  if (d.reihen.length > 1)
    d.reihen.forEach((r, j) => {
      const c = farbNr(r.farbe ?? j + 1);
      s += `<rect x="${W - Rr - 130}" y="${T - 22 + j * 16}" width="10" height="10" rx="2" class="g-a${c}" style="fill-opacity:.85"/><text x="${W - Rr - 115}" y="${T - 13 + j * 16}" class="g-zahl">${esc(r.name ?? `Reihe ${j + 1}`)}</text>`;
    });
  return svgRahmen(W, H, s, titel, eigenstaendig, id);
}

// ───────────────────────── Prüfen + Ausgabe ─────────────────────────

/** Prüft eine Grafik vollständig (inkl. Zeichnen). Liefert Fehlermeldungen; leer = in Ordnung. */
export function pruefeGrafik(g: unknown): string[] {
  const fehler: string[] = [];
  if (!g || typeof g !== "object") return ["keine Grafik (JSON-Objekt erwartet)"];
  const x = g as Grafik;
  if (!x.titel || typeof x.titel !== "string") fehler.push("titel fehlt");
  if (!x.beschreibung || typeof x.beschreibung !== "string" || x.beschreibung.length < 20) fehler.push("beschreibung fehlt oder ist zu kurz (wird vorgelesen)");
  if (!["diagramm", "fluss", "balken", "folie"].includes(x.typ)) fehler.push(`typ „${x.typ}“ unbekannt (diagramm, fluss, balken, folie)`);
  if (x.typ === "folie" && !x.bild) fehler.push("folie: bild fehlt");
  if (x.begriffe !== undefined && (!Array.isArray(x.begriffe) || x.begriffe.some((b) => typeof b !== "string"))) fehler.push("begriffe muss eine Liste von Texten sein");
  if (!fehler.length && x.typ !== "folie") {
    try {
      zeichne(x, true);
    } catch (e) {
      fehler.push(e instanceof Error ? e.message : String(e));
    }
  }
  return fehler;
}

function zeichne(g: Grafik, eigenstaendig: boolean): string {
  if (g.typ === "diagramm") return diagrammSvg(g, g.titel, eigenstaendig);
  if (g.typ === "fluss") return flussSvg(g, g.titel, eigenstaendig);
  if (g.typ === "balken") return balkenSvg(g, g.titel, eigenstaendig);
  throw new Error("kein SVG für diesen Typ");
}

/** Eigenständige SVG-Datei (mit Stil, heller Hintergrund) – für die Vorschau im Lernlauf */
export function grafikSvgDatei(g: Grafik): string {
  return zeichne(g, true);
}

/** JSON eines grafik-Blocks lesen (null bei Fehlern) */
export function leseGrafik(text: string): Grafik | null {
  try {
    const g = JSON.parse(text);
    return pruefeGrafik(g).length ? null : (g as Grafik);
  } catch {
    return null;
  }
}

/** Grafik als HTML-Abbildung (SVG bzw. Bild) mit Titel und vorlesbarer Beschreibung. Ungültige Grafiken werden nicht gezeigt. */
export function grafikHtml(g: Grafik | null, opt: { bildUrl?: (pfad: string) => string } = {}): string {
  if (!g) return "<!-- Grafik ungültig -->";
  let bild: string;
  try {
    if (g.typ === "folie") {
      const url = (opt.bildUrl ?? ((p: string) => `/api/grafik/${p.split("/").map(encodeURIComponent).join("/")}`))(g.bild);
      const masse = g.breite && g.hoehe ? ` width="${Math.round(g.breite)}" height="${Math.round(g.hoehe)}"` : "";
      bild = `<img src="${esc(url)}" alt=""${masse} loading="lazy" class="grafik-folie"/>`;
    } else bild = zeichne(g, false);
  } catch {
    return "<!-- Grafik ungültig -->";
  }
  const quelle = g.quelle ? ` <span class="grafik-quelle" data-vorlesen-aus>(${esc(g.quelle)})</span>` : "";
  return (
    `<figure class="grafik grafik-${g.typ}">` +
    `<div class="grafik-bild" data-kein-glossar>${bild}</div>` +
    `<figcaption data-vorlesen-block><span class="sr-only">Grafik: </span><strong class="grafik-titel">${esc(g.titel)}</strong><span class="sr-only">. </span>${quelle}<span class="grafik-text">${esc(g.beschreibung)}</span></figcaption>` +
    `</figure>\n`
  );
}

const BLOCK_RE = /^```grafik[^\S\n]*\n([\s\S]*?)\n```[^\S\n]*$/gm;

/** Alle grafik-Blöcke eines Markdown-Texts (nur gültige) */
export function grafikenIn(md: string | null | undefined): Grafik[] {
  const out: Grafik[] = [];
  for (const m of String(md ?? "").matchAll(BLOCK_RE)) {
    const g = leseGrafik(m[1]);
    if (g) out.push(g);
  }
  return out;
}

/** Markdown ohne grafik-Blöcke, Leerraum vereinheitlicht – um zu prüfen, dass beim Einfügen kein Text verändert wurde */
export function ohneGrafiken(md: string | null | undefined): string {
  return String(md ?? "")
    .replace(BLOCK_RE, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Grafiken zu einem Glossar-Begriff (über `begriffe`, ohne Groß/Klein) */
export function grafikenZuBegriff(grafiken: Grafik[], namen: string[]): Grafik[] {
  const n = new Set(namen.map((x) => x.trim().toLowerCase()));
  return grafiken.filter((g) => (g.begriffe ?? []).some((b) => n.has(b.trim().toLowerCase())));
}
