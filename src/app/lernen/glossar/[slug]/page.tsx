import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Vorlesen } from "@/components/Vorlesen";
import { requireUser } from "@/lib/supabase/server";
import { ladeVerlinker } from "@/lib/glossarDaten";
import { markdown, textHtml } from "@/lib/markdown";
import { kursFarbe } from "@/lib/farben";
import { anzeigeName, schoenerTitel } from "@/lib/lernen";
import type { FachTag } from "@/lib/glossar";
import { grafikHtml, grafikenIn, grafikenZuBegriff } from "@/lib/grafik";

export const dynamic = "force-dynamic";

/** Eigene Seite pro Fachbegriff (wie ein Wikipedia-Artikel) */
export default async function BegriffSeite({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase } = await requireUser();
  const [{ data: e }, begriffe] = await Promise.all([
    supabase.from("glossar").select("slug, begriff, synonyme, kurz, definition, faecher, themen").eq("slug", decodeURIComponent(slug)).maybeSingle(),
    ladeVerlinker(supabase).catch(() => null),
  ]);
  if (!e) notFound();
  const faecher = (e.faecher ?? []) as FachTag[];
  const definition = markdown(e.definition, begriffe, e.slug);
  const kurz = textHtml(e.kurz, begriffe);

  // Wo kommt der Begriff vor? (Themen, aus denen er stammt)
  const { data: ts } = (e.themen ?? []).length
    ? await supabase.from("lernthemen").select("id, titel, zusammenfassung, courses(name)").in("id", e.themen).eq("status", "fertig")
    : { data: [] };
  const themen = ((ts ?? []) as unknown as { id: string; titel: string; zusammenfassung: string | null; courses: { name: string } | null }[])
    // nur Themen, in denen der Begriff (oder ein Synonym) wirklich vorkommt; der Lernlauf ordnet ganze Pakete von Themen zu
    .filter((t) => [e.begriff, ...((e.synonyme ?? []) as string[])].some((n) => (t.zusammenfassung ?? "").toLowerCase().includes(n.toLowerCase())))
    .map((t) => ({ id: t.id, titel: schoenerTitel(t.titel, t.zusammenfassung), fach: t.courses ? anzeigeName(t.courses.name) : "" }))
    .sort((a, b) => a.titel.localeCompare(b.titel, "de", { numeric: true }));

  // Grafiken aus den Themen, die diesen Begriff veranschaulichen (Feld "begriffe" der Grafik)
  const namen = [e.begriff, ...((e.synonyme ?? []) as string[])];
  const gesehen = new Set<string>();
  const grafiken = ((ts ?? []) as unknown as { id: string; zusammenfassung: string | null }[])
    .flatMap((t) => grafikenZuBegriff(grafikenIn(t.zusammenfassung), namen).map((g) => ({ g, themaId: t.id })))
    .filter(({ g }) => !gesehen.has(g.titel) && !!gesehen.add(g.titel))
    .slice(0, 4);

  // Verwandte Begriffe: die in Kurzfassung und Erklärung verlinkt sind
  const verwandt = [...new Set([...`${kurz}${definition}`.matchAll(/data-begriff="([^"]+)"/g)].map((m) => m[1]))].slice(0, 12);
  const { data: vs } = verwandt.length ? await supabase.from("glossar").select("slug, begriff").in("slug", verwandt) : { data: [] };

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <nav className="flex flex-wrap items-center gap-x-1.5 text-sm font-medium text-zinc-500" aria-label="Pfad">
          <Link href="/lernen" className="hover:text-zinc-900 dark:hover:text-zinc-100">Lernen</Link>
          <span aria-hidden>›</span>
          <Link href="/lernen/glossar" className="hover:text-zinc-900 dark:hover:text-zinc-100">Glossar</Link>
        </nav>
        <div>
          <h1 className="seitentitel">{e.begriff}</h1>
          {(e.synonyme ?? []).length > 0 && <p className="mt-1 text-sm text-zinc-500">auch: {(e.synonyme as string[]).join(", ")}</p>}
          <p className="mt-3 flex flex-wrap items-center gap-2">
            {faecher.map((f) => (
              <Link
                key={f.fach}
                href={`/lernen/glossar?fach=${encodeURIComponent(f.fach)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                <span className="h-2 w-2 rounded-full" style={{ background: kursFarbe(f.fach) }} aria-hidden />
                {f.fach}
              </Link>
            ))}
            <Vorlesen />
          </p>
        </div>

        <article data-vorlesen className="prosa karte !p-5 sm:!p-7">
          <p className="kasten kasten-definition !mt-0" dangerouslySetInnerHTML={{ __html: kurz }} />
          <div dangerouslySetInnerHTML={{ __html: definition }} />
          {faecher.some((f) => f.zusatz) && (
            <>
              <h2>In den einzelnen Fächern</h2>
              <ul>
                {faecher
                  .filter((f) => f.zusatz)
                  .map((f) => (
                    <li key={f.fach}>
                      <strong>{f.fach}:</strong> <span dangerouslySetInnerHTML={{ __html: textHtml(f.zusatz!, begriffe) }} />
                    </li>
                  ))}
              </ul>
            </>
          )}
        </article>

        {grafiken.length > 0 && (
          <section data-vorlesen className="prosa karte !p-5 sm:!p-7">
            <h2 className="!mt-0">{grafiken.length === 1 ? "Grafik" : "Grafiken"}</h2>
            {grafiken.map(({ g, themaId }) => (
              <div key={g.titel}>
                <div dangerouslySetInnerHTML={{ __html: grafikHtml(g) }} />
                <p data-vorlesen-aus className="!-mt-2 text-center text-xs">
                  <Link href={`/lernen/${themaId}`} className="text-accent-600 hover:underline dark:text-accent-400">Zum Thema →</Link>
                </p>
              </div>
            ))}
          </section>
        )}

        {(vs ?? []).length > 0 && (
          <section className="karte flex flex-col gap-2">
            <h2 className="abschnitt">Verwandte Begriffe</h2>
            <div className="flex flex-wrap gap-1.5">
              {(vs as { slug: string; begriff: string }[]).map((v) => (
                <Link key={v.slug} href={`/lernen/glossar/${v.slug}`} className="begriff rounded-full !no-underline border border-zinc-200 px-3 py-1 text-sm dark:border-zinc-700" data-begriff={v.slug}>
                  {v.begriff}
                </Link>
              ))}
            </div>
          </section>
        )}

        {themen.length > 0 && (
          <section className="karte flex flex-col gap-2">
            <h2 className="abschnitt">Kommt vor in</h2>
            <ul className="flex flex-col">
              {themen.map((t) => (
                <li key={t.id}>
                  <Link href={`/lernen/${t.id}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: kursFarbe(t.fach) }} aria-hidden />
                    <span className="truncate">{t.titel}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
