// „Erklär's mir einfacher“: Prompt für die KI-Erklärung einer Lernfrage (ohne Netz testbar).
import { alsText } from "./bewerten.ts";

export type ErklaerStufe = "einfach" | "beispiel" | "kind";

export const STUFEN_TEXT: Record<ErklaerStufe, string> = {
  einfach: "Einfacher erklären",
  beispiel: "Mit Alltagsbeispiel",
  kind: "Noch einfacher",
};

export function erklaerPrompt(p: { frage: string; antwort: string; optionen?: string[]; kontext?: string; stufe: ErklaerStufe; kurs?: string }): string {
  const stil = {
    einfach: "Erkläre das Thema hinter der Frage einfacher als im Skript: kurze Sätze, keine unnötigen Fachwörter (wenn doch, kurz erklären). Gliedere in 2–4 kurze Absätze oder Stichpunkte.",
    beispiel: "Erkläre das Thema hinter der Frage mit einem konkreten, anschaulichen Alltagsbeispiel (z. B. aus dem Studentenleben, Einkaufen, Nebenjob), das Schritt für Schritt zeigt, wie es funktioniert. Verbinde das Beispiel am Ende wieder mit der Frage.",
    kind: "Erkläre das Thema hinter der Frage so einfach, dass es eine 14-Jährige versteht. Ein Bild oder Vergleich, ganz kurze Sätze, höchstens 120 Wörter.",
  }[p.stufe];
  const optionen = p.optionen?.length ? `\nAntwortmöglichkeiten:\n${p.optionen.map((o) => `- ${alsText(o)}`).join("\n")}\n` : "";
  const kontext = p.kontext ? `\nAusschnitt aus der Zusammenfassung der Vorlesung (dazu passt die Frage):\n"""\n${alsText(p.kontext).slice(0, 5000)}\n"""\n` : "";
  return `Du bist ein geduldiger Tutor an der Uni Mannheim${p.kurs ? ` im Fach ${p.kurs}` : ""} und hilfst einem Erstsemester, der eine Lernfrage nicht verstanden hat.

Frage:
${alsText(p.frage)}
${optionen}
Musterlösung:
${alsText(p.antwort)}
${kontext}
${stil}
Bleib inhaltlich exakt bei der Vorlesung und der Musterlösung, erfinde keine anderen Definitionen. Schreib auf Deutsch, per du, ohne Begrüßung und ohne Rückfrage am Ende.
Formatiere mit Markdown (**fett** für die 1–3 wichtigsten Begriffe, Stichpunkte erlaubt, keine Überschriften). Formeln in LaTeX zwischen $…$.
Schließe mit einer Zeile „**Merksatz:** …“ (ein Satz).`;
}
