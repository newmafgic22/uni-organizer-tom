import { abschnitte, type Abschnitt } from "./markdown.ts";

const STOPP = new Set(
  "dass diese dieser dieses einem einen einer eines nicht oder sowie werden wird wurde sind sein seine ihre ihren wenn dann also aber auch beim durch gibt immer mehr weil welche welcher welches warum wieso wobei zwischen ohne unter über nach sich noch kann können muss müssen soll sollte richtig falsch aussage aussagen folgende folgenden trifft treffen antwort frage nennen erklären beschreiben begründen beispiel".split(" "),
);

/** Wortstämme (grob: Kleinbuchstaben, erste 7 Zeichen) eines Textes */
function staemme(text: string): string[] {
  return (text ?? "")
    .toLowerCase()
    .replace(/<[^>]+>|\$[^$]*\$/g, " ")
    .split(/[^a-zäöüß0-9-]+/)
    .filter((w) => w.length > 3 && !STOPP.has(w))
    .map((w) => w.slice(0, 7));
}

/**
 * Findet den Abschnitt der Zusammenfassung, der eine Frage erklärt.
 * Hat der Lernlauf einen Abschnitt genannt, zählt der zuerst; sonst Worttreffer (seltene Wörter zählen mehr, Treffer in der Überschrift doppelt).
 */
export function findeStelle(zusammenfassung: string, frage: string, antwort = "", abschnitt?: string): Abschnitt | null {
  const liste = abschnitte(zusammenfassung).filter((a) => a.ebene >= 2 && !/wichtigste|klausurfokus|überblick in/i.test(a.titel));
  if (!liste.length) return null;
  if (abschnitt) {
    const a = abschnitt.toLowerCase().trim();
    const genau = liste.find((x) => x.titel.toLowerCase().trim() === a) ?? liste.find((x) => x.titel.toLowerCase().includes(a) || a.includes(x.titel.toLowerCase()));
    if (genau) return genau;
  }
  const docs = liste.map((x) => ({ x, titel: new Set(staemme(x.titel)), text: new Set(staemme(x.titel + " " + x.text)) }));
  const df = new Map<string, number>();
  for (const d of docs) for (const w of d.text) df.set(w, (df.get(w) ?? 0) + 1);
  // Frage zählt doppelt, die Antwort hilft bei kurzen Fragen
  const q = [...staemme(frage), ...staemme(frage), ...staemme(antwort)];
  let best: { x: Abschnitt; s: number } | null = null;
  for (const d of docs) {
    let s = 0;
    for (const w of q) {
      if (!d.text.has(w)) continue;
      const idf = Math.log(1 + docs.length / (df.get(w) ?? 1));
      s += idf * (d.titel.has(w) ? 2 : 1);
    }
    // ### -Abschnitte sind genauer als ## (die enthalten oft alles)
    if (d.x.ebene === 3) s *= 1.1;
    if (!best || s > best.s) best = { x: d.x, s };
  }
  return best && best.s > 0 ? best.x : null;
}
