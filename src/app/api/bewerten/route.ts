import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { bewertungsPrompt, kiAntwortLesen, MAX_ANTWORT } from "@/lib/bewerten";
import { kiAnbieter, kiDa, kiFragen, KiFehler } from "@/lib/ki";

// Eigene Antwort bei offenen Fragen von einer KI bewerten lassen (Anbieter siehe src/lib/ki.ts).

export const maxDuration = 60;

export async function GET() {
  return NextResponse.json({ ki: kiDa(), anbieter: kiAnbieter() });
}

export async function POST(req: Request) {
  const { user } = await requireUser();
  if (!user) return NextResponse.json({ fehler: "nicht angemeldet" }, { status: 401 });
  if (!kiDa()) return NextResponse.json({ fehler: "Die KI-Prüfung ist noch nicht eingerichtet." }, { status: 503 });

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
  try {
    return NextResponse.json(await kiFragen(prompt, kiAntwortLesen, { json: true, timeoutMs: 15_000, schnell: true }));
  } catch (e) {
    const f = e as KiFehler;
    return NextResponse.json(
      { fehler: f.limit ? "Die KI ist gerade ausgelastet. Probier es in einer Minute nochmal oder bewerte selbst." : "Die KI-Prüfung hat gerade nicht geklappt. Bewerte bitte selbst." },
      { status: 502, headers: { "x-ki-grund": (f.grund ?? "").slice(0, 200).replace(/[^\x20-\x7e]/g, "?") } },
    );
  }
}
