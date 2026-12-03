import Link from "next/link";
import { Nav } from "@/components/Nav";
import { EigeneKarten } from "@/components/EigeneKarten";
import { requireUser } from "@/lib/supabase/server";
import { ladeFaecher } from "@/lib/gliederung";
import { ladeMitglieder } from "@/lib/gruppeDaten";
import { markdown } from "@/lib/markdown";
import { kurz, kursFarbe } from "@/lib/farben";
import type { EigeneKarte } from "@/lib/karteikartenDaten";

export const dynamic = "force-dynamic";

export default async function EigeneKartenSeite({ searchParams }: { searchParams: Promise<{ fach?: string }> }) {
  const { fach } = await searchParams;
  const { supabase, user } = await requireUser();
  const [faecher, res, mitglieder] = await Promise.all([
    ladeFaecher(supabase),
    supabase.from("eigene_karten").select("id, user_id, course_id, vorne, hinten, created_at").order("created_at", { ascending: false }).limit(5000),
    ladeMitglieder(supabase, user!.id),
  ]);
  const name = new Map(mitglieder.map((m) => [m.id, m.name]));
  // Karten von Übungs-Kursen dem Fach zuordnen
  const fachVon = new Map(faecher.flatMap((f) => f.kursIds.map((k) => [k, f.id] as const)));
  const karten = ((res.data ?? []) as EigeneKarte[]).map((k) => ({
    id: k.id,
    mein: k.user_id === user!.id,
    autor: name.get(k.user_id) ?? "der Gruppe",
    courseId: k.course_id ? (fachVon.get(k.course_id) ?? k.course_id) : null,
    vorne: k.vorne,
    hinten: k.hinten,
    vorneHtml: markdown(k.vorne),
    hintenHtml: markdown(k.hinten),
  }));
  const wahl = faecher.map((f) => ({ id: f.id, name: kurz(f.name), farbe: kursFarbe(kurz(f.name)) }));

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href={`/lernen/karteikarten${fach ? `?fach=${fach}&quelle=eigen` : "?quelle=eigen"}`} className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
          ← Karteikarten
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="seitentitel">Eigene Karten</h1>
            <p className="mt-1 text-sm text-zinc-500">Was dir in der Vorlesung oder beim Lernen auffällt, direkt als Karte festhalten. Sie landen mit in der Lernkartei.</p>
          </div>
          {karten.length > 0 && (
            <Link href={`/lernen/karteikarten?quelle=eigen${fach ? `&fach=${fach}` : ""}`} className="knopf">
              Eigene Karten lernen
            </Link>
          )}
        </div>
        <EigeneKarten karten={karten} faecher={wahl} startFach={wahl.some((f) => f.id === fach) ? fach! : null} />
      </main>
    </>
  );
}
