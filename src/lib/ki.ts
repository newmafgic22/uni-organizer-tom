// Gemeinsamer KI-Aufruf für alle Lernfunktionen (Bewerten, Erklären, Rechenweg prüfen, Mindmaps).
// Anbieter: Google Gemini (Gratis-Kontingent, Env GEMINI_API_KEY), mehrere Gratis-Modelle nacheinander,
// sonst Claude API (Env ANTHROPIC_API_KEY) als Reserve. Nur auf dem Server benutzen.

const clean = (s?: string) => s?.trim().replace(/^["']|["']$/g, "") || undefined;
const GEMINI_KEY = clean(process.env.GEMINI_API_KEY);
// Gratis-Modelle sind oft kurz überlastet (503) → mehrere probieren
const GEMINI_MODELLE = [...new Set([clean(process.env.GEMINI_MODEL), "gemini-flash-latest", "gemini-2.5-flash", "gemini-flash-lite-latest", "gemini-2.5-flash-lite"].filter(Boolean) as string[])];
const ANTHROPIC_KEY = clean(process.env.ANTHROPIC_API_KEY);
const ANTHROPIC_MODEL = clean(process.env.ANTHROPIC_MODEL) ?? "claude-haiku-5-5";

export const kiDa = () => Boolean(GEMINI_KEY || ANTHROPIC_KEY);
export const kiAnbieter = () => (GEMINI_KEY ? "gemini" : ANTHROPIC_KEY ? "claude" : null);

type Optionen = { json?: boolean; maxTokens?: number; temperatur?: number; timeoutMs?: number; /** ohne „Nachdenken“ (viel schneller, für Erklärungen) */ schnell?: boolean };

const gemini = (modell: string) => async (prompt: string, o: Optionen): Promise<string> => {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modell}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY! },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: o.temperatur ?? 0.2,
        ...(o.json ? { responseMimeType: "application/json" } : {}),
        maxOutputTokens: o.maxTokens ?? 2048,
        // 2.5-Modelle: Denken abschalten = Antwort in wenigen Sekunden
        ...(o.schnell && /2\.5-flash/.test(modell) ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
      },
    }),
    signal: AbortSignal.timeout(o.timeoutMs ?? 20_000),
  });
  if (!r.ok) throw new Error(`Gemini ${modell} ${r.status}: ${(await r.text()).replace(/\s+/g, " ").slice(0, 300)}`);
  const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
  return j.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("") ?? "";
};

async function claude(prompt: string, o: Optionen): Promise<string> {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": ANTHROPIC_KEY!, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: ANTHROPIC_MODEL, max_tokens: o.maxTokens ?? 1500, messages: [{ role: "user", content: prompt }] }),
    signal: AbortSignal.timeout(o.timeoutMs ?? 20_000),
  });
  if (!r.ok) throw new Error(`Claude ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = (await r.json()) as { content?: { type: string; text?: string }[] };
  return j.content?.map((c) => c.text ?? "").join("") ?? "";
}

export class KiFehler extends Error {
  constructor(public grund: string, public limit: boolean) {
    super(limit ? "Die KI ist gerade ausgelastet. Probier es in einer Minute nochmal." : "Die KI hat gerade nicht geantwortet. Probier es gleich nochmal.");
  }
}

/** Fragt die KI. `lesen` prüft die Antwort (null = unbrauchbar → nächster Versuch/Modell). */
export async function kiFragen<T>(prompt: string, lesen: (text: string) => T | null, o: Optionen = {}): Promise<T> {
  const modelle = o.schnell ? [...new Set(["gemini-2.5-flash", "gemini-2.5-flash-lite", ...GEMINI_MODELLE])] : GEMINI_MODELLE;
  const anbieter = [...(GEMINI_KEY ? modelle.map(gemini) : []), ...(ANTHROPIC_KEY ? [claude] : [])];
  if (!anbieter.length) throw new KiFehler("nicht eingerichtet", false);
  let letzterFehler = "";
  for (const f of anbieter) {
    for (let versuch = 0; versuch < 2; versuch++) {
      try {
        const e = lesen(await f(prompt, o));
        if (e !== null) return e;
        letzterFehler = "unlesbare Antwort";
      } catch (err) {
        letzterFehler = (err as Error).message;
        // 4xx (Schlüssel/Modell falsch) oder 503 (überlastet): gleich das nächste Modell probieren
        if (/ (4\d\d|503):/.test(letzterFehler)) break;
      }
    }
  }
  console.error("KI fehlgeschlagen:", letzterFehler);
  throw new KiFehler(letzterFehler, /429|RESOURCE_EXHAUSTED|quota/i.test(letzterFehler));
}

/** JSON aus einer KI-Antwort holen (auch wenn es in ```json … ``` steckt) */
export function jsonAus(text: string): Record<string, unknown> | null {
  const roh = text.match(/\{[\s\S]*\}/)?.[0];
  if (!roh) return null;
  try {
    return JSON.parse(roh) as Record<string, unknown>;
  } catch {
    return null;
  }
}
