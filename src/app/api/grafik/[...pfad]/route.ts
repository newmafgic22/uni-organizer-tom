import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient, requireUser } from "@/lib/supabase/server";

// Folien-Ausschnitte für Grafiken (Bucket "grafiken", Pfad <thema-id>/<datei>.png).
// Prüft per RLS, dass das Thema für den Nutzer sichtbar ist (Fynn sieht Toms Themen), und liefert das Bild aus.
export async function GET(req: NextRequest, { params }: { params: Promise<{ pfad: string[] }> }) {
  const { pfad } = await params;
  if (pfad.length !== 2 || !/^[0-9a-f-]{36}$/.test(pfad[0]) || !/^[\w-]+\.(png|jpe?g|webp)$/i.test(pfad[1])) return new NextResponse("Nicht gefunden", { status: 404 });
  const { supabase, user } = await requireUser();
  if (!user) return NextResponse.redirect(new URL("/login", req.url));
  const { data: t } = await supabase.from("lernthemen").select("id").eq("id", pfad[0]).maybeSingle();
  if (!t) return new NextResponse("Nicht gefunden", { status: 404 });
  const { data, error } = await createAdminClient().storage.from("grafiken").download(pfad.join("/"));
  if (error || !data) return new NextResponse("Nicht gefunden", { status: 404 });
  return new NextResponse(data, {
    headers: { "content-type": data.type || "image/png", "cache-control": "private, max-age=604800, immutable" },
  });
}
