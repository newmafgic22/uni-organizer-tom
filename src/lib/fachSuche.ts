// Suche über alles in einem Fach: Zusammenfassungen, Fragen, Altklausuren, Probeklausuren, Formeln, Fachbegriffe, Karteikarten, Dateien.
// Reine Hilfsfunktionen (Treffer prüfen, Ausschnitt, Hervorhebung); das Laden steht in der Fach-Seite.

export type TrefferArt = "zusammenfassung" | "frage" | "altklausur" | "probeklausur" | "formel" | "begriff" | "karte" | "datei";

export type Treffer = {
  art: TrefferArt;
  titel: string;
  /** Ausschnitt als HTML mit <mark> um die Suchwörter */
  ausschnitt: string;
  href: string;
  /** Herkunft, z. B. „VL 04“, „Altklausur 2019 T1, Aufgabe 4“ */
  quelle?: string;
  /** Antwort oder Rückseite (Markdown), aufklappbar */
  antwort?: string;
  /** Zahl der Fundstellen (bei Zusammenfassungen und Dateien) */
  anzahl?: number;
};

export const ARTEN: { art: TrefferArt; titel: string }[] = [
  { art: "zusammenfassung", titel: "Zusammenfassungen" },
  { art: "frage", titel: "Fragen und Aufgaben" },
  { art: "altklausur", titel: "Altklausuren und Übungsblätter" },
  { art: "probeklausur", titel: "Probeklausuren" },
  { art: "formel", titel: "Formeln" },
  { art: "begriff", titel: "Fachbegriffe" },
  { art: "karte", titel: "Karteikarten" },
  { art: "datei", titel: "Original-Dateien" },
];

/** klein, ohne Akzente (ä → a), gleiche Länge wie der Text (für die Position des Ausschnitts) */
export const falten = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

/** Suchwörter: alle müssen vorkommen */
export function woerter(frage: string): string[] {
  return [...new Set(falten(frage.normalize("NFC")).split(/\s+/).map((w) => w.trim()).filter((w) => w.length >= 2))].slice(0, 8);
}

/** Markdown, LaTeX und HTML grob zu lesbarem Text */
export function klartext(s: string | null | undefined): string {
  return (s ?? "")
    .normalize("NFC")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/```[^`]*```/g, " ")
    .replace(/[#*_`>|]+/g, " ")
    .replace(/\$\$?/g, "")
    .replace(/\\(?:text|mathrm|mathbf)\{([^}]*)\}/g, "$1")
    .replace(/\\[a-zA-Z]+/g, " ")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Kommen alle Wörter vor? */
export const passt = (text: string, w: string[]) => {
  if (!w.length) return false;
  const t = falten(text);
  return w.every((x) => t.includes(x));
};

/** Wie oft kommt das erste Wort vor? */
export function fundstellen(text: string, w: string[]): number {
  if (!w.length) return 0;
  const t = falten(text);
  let n = 0;
  for (let i = t.indexOf(w[0]); i >= 0; i = t.indexOf(w[0], i + w[0].length)) n++;
  return n;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Ausschnitt um die erste Fundstelle (Klartext), Suchwörter mit <mark> hervorgehoben, als HTML */
export function ausschnitt(text: string, w: string[], laenge = 200): string {
  const t = klartext(text);
  const f = falten(t);
  const stellen = w.map((x) => f.indexOf(x)).filter((i) => i >= 0);
  const pos = stellen.length ? Math.min(...stellen) : 0;
  let von = Math.max(0, pos - Math.round(laenge / 3));
  let bis = Math.min(t.length, von + laenge);
  if (bis - von < laenge) von = Math.max(0, bis - laenge);
  // nicht mitten im Wort anfangen oder aufhören
  if (von > 0) von = t.indexOf(" ", von) + 1 || von;
  if (bis < t.length) bis = t.lastIndexOf(" ", bis) > von ? t.lastIndexOf(" ", bis) : bis;
  const teil = t.slice(von, bis);
  return (von > 0 ? "… " : "") + hervorheben(teil, w) + (bis < t.length ? " …" : "");
}

/** Suchwörter im Text mit <mark> hervorheben (HTML-sicher) */
export function hervorheben(text: string, w: string[]): string {
  const f = falten(text);
  const an = new Array<boolean>(text.length).fill(false);
  for (const x of w) for (let i = f.indexOf(x); i >= 0; i = f.indexOf(x, i + 1)) for (let j = i; j < i + x.length && j < an.length; j++) an[j] = true;
  let out = "";
  let i = 0;
  while (i < text.length) {
    let j = i;
    while (j < text.length && an[j] === an[i]) j++;
    out += an[i] ? `<mark>${esc(text.slice(i, j))}</mark>` : esc(text.slice(i, j));
    i = j;
  }
  return out;
}

/** Erste Fundstelle im Originaltext (für den Sprung per Text-Fragment „#:~:text=“) */
export function fundwort(text: string, w: string[]): string | null {
  const t = klartext(text);
  const i = falten(t).indexOf(w[0] ?? "");
  return i >= 0 && w[0] ? t.slice(i, i + w[0].length) : null;
}
