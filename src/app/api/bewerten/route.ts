import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { bewertungsPrompt, kiAntwortLesen, MAX_ANTWORT } from "@/lib/bewerten";

// Eigene Antwort bei offenen Fragen von einer KI bewerten lassen.
// Anbieter: Google Gemini (Gratis-Kontingent, Env GEMINI_API_KEY, in Vercel seit 03.12. gesetzt), sonst Claude API (Env ANTHROPIC_API_KEY) als Reserve.

const clean = (s?: string) => s?.trim().replace(/^["']|["']$/g, "") || undefined;
const GEMINI_KEY = clean(process.env.GEMINI_API_KEY);
// Mehrere Modelle nacheinander: Gratis-Modelle sind oft kurz überlastet (503)
const GEMINI_MODELLE = [...new Set([clean(process.env.GEMINI_MODEL), "gemini-flash-latest", "gemini-2.5-flash", "gemini-flash-lite-latest", "gemini-2.5-flash-lite"].filter(Boolean) as string[])];
const ANTHROPIC_KEY = clean(process.env.ANTHROPIC_API_KEY);
const ANTHROPIC_MODEL = clean(process.env.ANTHROPIC_MODEL) ?? "claude-haiku-5-5";

export const maxDuration = 60;

export async function GET() {
  return NextResponse.json({ ki: Boolean(GEMINI_KEY || ANTHROPIC_KEY), anbieter: GEMINI_KEY ? "gemini" : ANTHROPIC_KEY ? "claude" : null });
}

const gemini = (modell: string) => async (prompt: string): Promise<string> => {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modell}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY! },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json", maxOutputTokens: 2048 },
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new Error(`Gemini ${modell} ${r.status}: ${(await r.text()).replace(/\s+/g, " ").slice(0, 300)}`);
  const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
  return j.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? "").join("") ?? "";
};

async function claude(prompt: string): Promise<string> {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": ANTHROPIC_KEY!, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: ANTHROPIC_MODEL, max_tokens: 800, messages: [{ role: "user", content: prompt }] }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) throw new Error(`Claude ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = (await r.json()) as { content?: { type: string; text?: string }[] };
  return j.content?.map((c) => c.text ?? "").join("") ?? "";
}

export async function POST(req: Request) {
  const { user } = await requireUser();
  if (!user) return NextResponse.json({ fehler: "nicht angemeldet" }, { status: 401 });
  if (!GEMINI_KEY && !ANTHROPIC_KEY) return NextResponse.json({ fehler: "Die KI-Prüfung ist noch nicht eingerichtet." }, { status: 503 });

  const b = (await req.json().catch(() => null)) as { frage?: string; musterloesung?: string; schritte?: string[]; antwort?: string; afb?: number } | null;
  const antwort = b?.antwort?.trim();
  if (!b?.frage || !antwort) return NextResponse.json({ fehler: "Frage oder Antwort fehlt" }, { status: 400 });
  if (antwort.length > MAX_ANTWORT) return NextResponse.json({ fehler: "Antwort ist zu lang" }, { status: 400 });

  const prompt = bewertungsPrompt({
    frage: b.frage.slice(0, 6000),
    musterloesung: (b.musterloesung ?? "").slice(0, 12000),
    schritte: Array.isArray(b.schritte) ? b.schritte.slice(0, 20).map((s) => String(s).slice(0, 2000)) : undefined,
    antwort,
    afb: typeof b.afb === "number" ? b.afb : undefined,
  });

  const anbieter = [...(GEMINI_KEY ? GEMINI_MODELLE.map(gemini) : []), ...(ANTHROPIC_KEY ? [claude] : [])];
  let letzterFehler = "";
  for (const f of anbieter) {
    // ein zweiter Versuch, falls die KI kein sauberes JSON liefert oder kurz überlastet ist
    for (let versuch = 0; versuch < 2; versuch++) {
      try {
        const e = kiAntwortLesen(await f(prompt));
        if (e) return NextResponse.json(e);
        letzterFehler = "unlesbare Antwort";
      } catch (err) {
        letzterFehler = (err as Error).message;
        // 4xx (Schlüssel/Modell falsch) oder 503 (überlastet): gleich das nächste Modell probieren
        if (/ (4\d\d|503):/.test(letzterFehler)) break;
      }
    }
  }
  console.error("KI-Bewertung fehlgeschlagen:", letzterFehler);
  const limit = /429|RESOURCE_EXHAUSTED|quota/i.test(letzterFehler);
  return NextResponse.json(
    { fehler: limit ? "Die KI ist gerade ausgelastet. Probier es in einer Minute nochmal oder bewerte selbst." : "Die KI-Prüfung hat gerade nicht geklappt. Bewerte bitte selbst." },
    { status: 502, headers: { "x-ki-grund": letzterFehler.slice(0, 200).replace(/[^\x20-\x7e]/g, "?") } },
  );
}
