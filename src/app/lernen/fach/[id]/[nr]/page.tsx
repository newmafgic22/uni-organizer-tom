import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Brotkrumen, WeiterZurueck } from "@/components/FachNavi";
import { Vorlesen } from "@/components/Vorlesen";
import { requireUser } from "@/lib/supabase/server";
import { fachVon, ladeFaecher, type Fach } from "@/lib/gliederung";
import { ladeStand } from "@/lib/fachStand";
import { abschnitte, markdown, textHtml } from "@/lib/markdown";
import { kursFarbe } from "@/lib/farben";
import { ladeVerlinker } from "@/lib/glossarDaten";
import { grafikHtml, grafikenIn } from "@/lib/grafik";

export const dynamic = "force-dynamic";

/** "> **Klausurfokus:** …" vom Anfang einer Zusammenfassung */
function klausurfokus(z: string | null | undefined) {
  const m = (z ?? "").match(/^>\s*\*\*Klausurfokus:?\*\*:?\s*([\s\S]*?)(?:\n(?!>)|$)/m);
  return m ? m[1].replace(/\n>\s?/g, " ").trim() : null;
}

/** Inhaltsverzeichnis des ganzen Fachs (Kapitel und ihre Themen), das aktuelle Kapitel aufgeklappt */
function FachInhalt({ fach, aktiv }: { fach: Fach; aktiv: number }) {
  return (
    <details open className="karte group !p-0 xl:sticky xl:top-24 xl:w-72 xl:shrink-0">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        Alle Kapitel
        <svg viewBox="0 0 20 20" className="h-4 w-4 text-zinc-400 transition-transform group-open:rotate-180" aria-hidden>
          <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <ol className="flex flex-col border-t border-zinc-100 px-2 py-2 text-sm dark:border-zinc-800">
        {fach.kapitel.map((k) => (
          <li key={k.nr}>
            <Link
              href={`/lernen/fach/${fach.id}/${k.nr}`}
              aria-current={k.nr === aktiv ? "page" : undefined}
              className={`block truncate rounded-lg px-2 py-1.5 ${k.nr === aktiv ? "bg-accent-50 font-semibold text-accent-700 dark:bg-accent-500/15 dark:text-accent-300" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"}`}
            >
              {k.nr}. {k.titel}
            </Link>
            {k.nr === aktiv && (
              <ol className="mb-1 ml-3 border-l border-zinc-200 pl-2 dark:border-zinc-700">
                {k.liste.map((t) => (
                  <li key={t.id}>
                    <a href={`#t-${t.id}`} className="block truncate rounded-lg px-2 py-1 text-[13px] text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100">
                      {t.titel}
                    </a>
                  </li>
                ))}
              </ol>
            )}
          </li>
        ))}
      </ol>
    </details>
  );
}

export default async function KapitelSeite({ params }: { params: Promise<{ id: string; nr: string }> }) {
  const { id, nr: nrText } = await params;
  const nr = Number(nrText);
  const { supabase } = await requireUser();
  const [faecher, prozent, begriffe] = await Promise.all([ladeFaecher(supabase, { mitText: true }), ladeStand(supabase), ladeVerlinker(supabase).catch(() => null)]);
  const fach = fachVon(faecher, id);
  const k = fach?.kapitel[nr - 1];
  if (!fach || !k) notFound();
  const farbe = kursFarbe(fach.name);
  // die wichtigsten Grafiken der Themen dieses Kapitels (vom Grafik-Lauf mit "wichtig" markiert)
  const grafiken = k.liste.flatMap((t) => grafikenIn(t.zusammenfassung).filter((g) => g.wichtig).map((g) => ({ g, t }))).slice(0, 6);

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl xl:max-w-5xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Brotkrumen fach={fach} />
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-lg font-bold text-white" style={{ background: farbe }}>{k.nr}</span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-zinc-500">Kapitel {k.nr} von {fach.kapitel.length} · {prozent(k.liste)} % sitzen</p>
            <h1 className="seitentitel">{k.titel}</h1>
          </div>
        </div>
        <div>
          <Vorlesen label="Kapitel vorlesen" />
        </div>
        <div className="flex flex-col gap-4 xl:flex-row-reverse xl:items-start">
          <FachInhalt fach={fach} aktiv={k.nr} />
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            {(k.ueberblick || k.kurz) && (
              <article data-vorlesen className="prosa karte !p-5 sm:!p-7" dangerouslySetInnerHTML={{ __html: markdown(k.ueberblick ?? k.kurz ?? "", begriffe) }} />
            )}
            {grafiken.length > 0 && (
              <section data-vorlesen className="prosa karte !p-5 sm:!p-7">
                <h2 className="!mt-0">Die wichtigsten Grafiken</h2>
                {grafiken.map(({ g, t }, i) => (
                  <div key={i}>
                    <div dangerouslySetInnerHTML={{ __html: grafikHtml(g) }} />
                    <p data-vorlesen-aus className="!-mt-2 text-center text-xs">
                      <Link href={`/lernen/${t.id}`} className="text-accent-600 hover:underline dark:text-accent-400">aus „{t.titel}“ →</Link>
                    </p>
                  </div>
                ))}
              </section>
            )}
            <h2 className="abschnitt pt-2">Themen in diesem Kapitel</h2>
            {k.liste.map((t, i) => {
              const fokus = klausurfokus(t.zusammenfassung);
              const teile = abschnitte(t.zusammenfassung ?? "").filter((a) => a.ebene === 2 && !/wichtigste|klausurfokus/i.test(a.titel));
              const p = prozent([t]);
              return (
                <section key={t.id} id={`t-${t.id}`} data-vorlesen className="karte flex scroll-mt-24 flex-col gap-2.5">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-zinc-100 text-xs font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/lernen/${t.id}`} data-vorlesen-block className="font-semibold leading-snug hover:text-accent-600 dark:hover:text-accent-400">{t.titel}</Link>
                      <span className="balken mt-1.5 h-1 w-24" title={`${p} % der Fragen sitzen`}>
                        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${p}%`, background: farbe }} />
                      </span>
                    </div>
                  </div>
                  {fokus && <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400" dangerouslySetInnerHTML={{ __html: textHtml(fokus, begriffe) }} />}
                  {teile.length > 0 && (
                    <div data-vorlesen-aus className="flex flex-wrap gap-1.5">
                      {teile.slice(0, 8).map((a) => (
                        <Link key={a.id} href={`/lernen/${t.id}#${a.id}`} className="chip hover:!bg-accent-100 hover:!text-accent-700 dark:hover:!bg-accent-500/15 dark:hover:!text-accent-300">
                          {a.titel.replace(/^\d+(?:\.\d+)*\.?\s+/, "")}
                        </Link>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link href={`/lernen/${t.id}`} className="knopf !py-1.5">Lesen</Link>
                    <Link href={`/lernen/${t.id}?tab=katalog`} className="knopf-2 !py-1.5">Abfragen</Link>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
        <WeiterZurueck fach={fach} ist={(s) => s.art === "kapitel" && s.nr === k.nr} />
      </main>
    </>
  );
}
