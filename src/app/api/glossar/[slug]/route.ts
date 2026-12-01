import { NextResponse, type NextRequest } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { textHtml } from "@/lib/markdown";
import type { FachTag } from "@/lib/glossar";

// Kurzinfo für die Vorschau-Karte (Hover am PC, einmal tippen am iPad/iPhone)
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase, user } = await requireUser();
  if (!user) return NextResponse.json({ fehler: "nicht angemeldet" }, { status: 401 });
  const { data } = await supabase.from("glossar").select("slug, begriff, synonyme, kurz, faecher").eq("slug", slug).maybeSingle();
  if (!data) return NextResponse.json({ fehler: "nicht gefunden" }, { status: 404 });
  return NextResponse.json(
    { slug: data.slug, begriff: data.begriff, synonyme: data.synonyme ?? [], kurzHtml: textHtml(data.kurz), faecher: ((data.faecher ?? []) as FachTag[]).map((f) => f.fach) },
    { headers: { "cache-control": "private, max-age=300" } },
  );
}
