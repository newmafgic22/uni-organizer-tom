import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { kiDa, kiFragen, KiFehler } from "@/lib/ki";
import { pruefLesen, pruefPrompt, variantenPrompt, varianteLesen } from "@/lib/rechnen";
import { textHtml } from "@/lib/markdown";

// Rechenaufgaben-Trainer: Rechenweg prüfen (Schritt für Schritt) oder dieselbe Aufgabe mit neuen Zahlen (Gemini gratis, siehe src/lib/ki.ts).
export const maxDuration = 60;

type Body = { aktion?: string; fach?: string; aufgabe?: string; schritte?: string[]; ergebnis?: string; rechenweg?: string; antwort?: string };

export async function POST(req: Request) {
  const { user } = await requireUser();
  if (!user) return NextResponse.json({ fehler: "nicht angemeldet" }, { status: 401 });
  if (!kiDa()) return NextResponse.json({ fehler: "Die KI ist noch nicht eingerichtet." }, { status: 503 });
  const b = (await req.json().catch(() => null)) as Body | null;
  if (!b?.aufgabe) return NextResponse.json({ fehler: "Aufgabe fehlt" }, { status: 400 });
  const basis = {
    fach: b.fach?.slice(0, 80),
    aufgabe: b.aufgabe.slice(0, 4000),
    schritte: (Array.isArray(b.schritte) ? b.schritte : []).slice(0, 15).map((s) => String(s).slice(0, 1500)),
    ergebnis: String(b.ergebnis ?? "").slice(0, 1500),
  };
  try {
    if (b.aktion === "variante") {
      const v = await kiFragen(variantenPrompt(basis), varianteLesen, { json: true, temperatur: 0.7, maxTokens: 3000 });
      return NextResponse.json({ ...v, h: { aufgabe: textHtml(v.aufgabe), schritte: v.schritte.map((s) => textHtml(s)), ergebnis: textHtml(v.ergebnis) } });
    }
    const rechenweg = String(b.rechenweg ?? "").slice(0, 4000);
    const antwort = String(b.antwort ?? "").slice(0, 300);
    if (!rechenweg.trim() && !antwort.trim()) return NextResponse.json({ fehler: "Rechenweg fehlt" }, { status: 400 });
    const r = await kiFragen(pruefPrompt({ ...basis, rechenweg, antwort }), (t) => pruefLesen(t, rechenweg), { json: true, maxTokens: 3000 });
    return NextResponse.json({
      ...r,
      h: { feedback: textHtml(r.feedback), tipp: r.tipp ? textHtml(r.tipp) : undefined, kommentare: r.schritte.map((s) => (s.kommentar ? textHtml(s.kommentar) : null)) },
    });
  } catch (e) {
    return NextResponse.json({ fehler: (e as KiFehler).message }, { status: 502 });
  }
}
