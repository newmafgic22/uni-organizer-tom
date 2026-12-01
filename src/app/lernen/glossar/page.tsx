import Link from "next/link";
import { Nav } from "@/components/Nav";
import { GlossarSuche } from "@/components/GlossarSuche";
import { requireUser } from "@/lib/supabase/server";
import { ladeGlossar } from "@/lib/glossarDaten";
import { textHtml } from "@/lib/markdown";

export const dynamic = "force-dynamic";

/** Glossar: alle Fachbegriffe über alle Kurse, mit Suche und Filter nach Fach */
export default async function Glossar({ searchParams }: { searchParams: Promise<{ fach?: string; q?: string }> }) {
  const { fach, q } = await searchParams;
  const { supabase } = await requireUser();
  const eintraege = await ladeGlossar(supabase);
  const faecher = [...new Set(eintraege.flatMap((e) => e.faecher.map((f) => f.fach)))].sort((a, b) => a.localeCompare(b, "de"));
  const liste = eintraege.map((e) => ({
    slug: e.slug,
    begriff: e.begriff,
    synonyme: e.synonyme,
    kurz: e.kurz.replace(/\$[^$]*\$/g, ""),
    kurzHtml: textHtml(e.kurz),
    faecher: e.faecher.map((f) => f.fach),
  }));

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <div>
          <h1 className="seitentitel">Glossar</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Alle Fachbegriffe aus deinen Kursen. In den Zusammenfassungen sind sie gepunktet unterstrichen: am PC mit der Maus drüberfahren, am iPad einmal antippen.
          </p>
        </div>
        {liste.length ? (
          <GlossarSuche eintraege={liste} faecher={faecher} startFach={fach && faecher.includes(fach) ? fach : null} startFrage={q ?? ""} />
        ) : (
          <p className="flex items-start gap-2 rounded-2xl border border-accent-200 bg-accent-50 px-4 py-3 text-sm text-accent-900 dark:border-accent-500/30 dark:bg-accent-500/10 dark:text-accent-200">
            <span className="mt-1 h-2 w-2 shrink-0 animate-pulse rounded-full bg-accent-500" aria-hidden />
            <span>Der Lernlauf sammelt gerade die Fachbegriffe aus deinen Zusammenfassungen, in Klausur-Reihenfolge (VWL zuerst). Schau gleich nochmal vorbei.</span>
          </p>
        )}
      </main>
    </>
  );
}
