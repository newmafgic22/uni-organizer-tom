import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { kiFragen, KiFehler, kiDa } from "@/lib/ki";
import { erklaerPrompt, type ErklaerStufe } from "@/lib/erklaeren";
import { findeStelle } from "@/lib/stelle";
import { markdown } from "@/lib/markdown";

// „Erklär's mir einfacher“: KI erklärt das Thema hinter einer Frage (Gemini gratis, siehe src/lib/ki.ts).
export const maxDuration = 60;

export async function POST(req: Request) {
  const { supabase, user } = await requireUser();
  if (!user) return NextResponse.json({ fehler: "nicht angemeldet" }, { status: 401 });
  if (!kiDa()) return NextResponse.json({ fehler: "Die KI ist noch nicht eingerichtet." }, { status: 503 });
  const b = (await req.json().catch(() => null)) as { frage?: string; antwort?: string; optionen?: string[]; themaId?: string; abschnitt?: string; stufe?: string } | null;
  if (!b?.frage) return NextResponse.json({ fehler: "Frage fehlt" }, { status: 400 });
  const stufe: ErklaerStufe = b.stufe === "beispiel" || b.stufe === "kind" ? b.stufe : "einfach";

  // passender Abschnitt der Zusammenfassung als Grundlage, damit die KI bei der Vorlesung bleibt
  let kontext: string | undefined;
  let kurs: string | undefined;
  if (b.themaId) {
    const { data: t } = await supabase.from("lernthemen").select("zusammenfassung, courses(name)").eq("id", b.themaId).maybeSingle();
    if (t?.zusammenfassung) {
      const a = findeStelle(t.zusammenfassung, b.frage, b.antwort ?? "", b.abschnitt);
      if (a) kontext = `${a.titel}\n${a.text}`;
    }
    kurs = (t?.courses as unknown as { name?: string } | null)?.name;
  }
  const prompt = erklaerPrompt({
    frage: b.frage.slice(0, 6000),
    antwort: (b.antwort ?? "").slice(0, 8000),
    optionen: Array.isArray(b.optionen) ? b.optionen.slice(0, 8).map((o) => String(o).slice(0, 1000)) : undefined,
    kontext,
    kurs,
    stufe,
  });
  try {
    const text = await kiFragen(prompt, (t) => (t.trim().length > 20 ? t.trim() : null), { temperatur: 0.5, maxTokens: 1500, schnell: true });
    return NextResponse.json({ html: markdown(text.replace(/^#+\s.*$/gm, "")) });
  } catch (e) {
    return NextResponse.json({ fehler: (e as KiFehler).message }, { status: 502 });
  }
}
