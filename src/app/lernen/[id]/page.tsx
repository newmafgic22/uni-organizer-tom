import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Abfrage } from "@/components/Abfrage";
import { requireUser } from "@/lib/supabase/server";
import { istMitglied } from "@/lib/allowed";
import { abschnitte, markdown } from "@/lib/markdown";
import { STATUS_TEXT, anzeigeName, aufgabeAlsKarte, schoenerTitel, type Aufgabe, type KatalogFrage } from "@/lib/lernen";
import { kartenHtml } from "@/lib/karten";
import { LernzeitMesser } from "@/components/LernzeitMesser";
import { Vorlesen } from "@/components/Vorlesen";
import { themaLoeschen } from "../actions";
import { kursFarbe } from "@/lib/farben";
import { fachVon, ladeFaecher } from "@/lib/gliederung";
import { Brotkrumen, WeiterZurueck } from "@/components/FachNavi";
import { ladeVerlinker } from "@/lib/glossarDaten";

export const dynamic = "force-dynamic";

const TABS = [
  ["zusammenfassung", "Zusammenfassung"],
  ["katalog", "Abfragekatalog"],
  ["aufgaben", "Übungsaufgaben"],
] as const;

export default async function Thema({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab = "zusammenfassung" } = await searchParams;
  const { supabase, user } = await requireUser();
  const [{ data: t }, faecher, begriffe] = await Promise.all([
    supabase
      .from("lernthemen")
      .select("id, titel, status, fehler, zusammenfassung, katalog, aufgaben, material_id, course_id, art, courses(name)")
      .eq("id", id)
      .maybeSingle(),
    ladeFaecher(supabase).catch(() => []),
    ladeVerlinker(supabase).catch(() => null),
  ]);
  if (!t) notFound();
  // Fach-Zusammenfassung: in welchem Kapitel steht das Thema? (für Pfad und Weiterblättern)
  const fach = t.art !== "altklausur" && t.status === "fertig" ? fachVon(faecher, t.course_id) : undefined;
  const kapitelNr = fach?.kapitel.find((k) => k.themen.includes(t.id))?.nr ?? null;
  const kursRoh = (t.courses as unknown as { name: string } | null)?.name;
  const kurs = kursRoh ? anzeigeName(kursRoh) : undefined;
  const katalog = (t.katalog ?? []) as KatalogFrage[];
  const aufgaben = (t.aufgaben ?? []) as Aufgabe[];
  const titel = schoenerTitel(t.titel, t.zusammenfassung);
  const inhalt = abschnitte(t.zusammenfassung ?? "").filter((a) => a.ebene === 2);
  const tabs = TABS.filter(([k]) => k !== "aufgaben" || aufgaben.length).map(([k, l]) =>
    t.art === "altklausur" ? ([k, k === "zusammenfassung" ? "Überblick" : k === "katalog" ? "Aufgaben üben" : l] as const) : ([k, l] as const),
  );

  return (
    <>
      <Nav />
      <main className={`mx-auto ${tab === "zusammenfassung" ? "max-w-3xl xl:max-w-5xl" : "max-w-3xl"} px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5`}>
        {fach ? (
          <Brotkrumen fach={fach} kapitel={kapitelNr} />
        ) : (
          <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Alle Themen</Link>
        )}
        <div>
          {kurs && !fach && (
            <p className="flex items-center gap-2 text-sm font-medium text-zinc-500">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: kursFarbe(kurs) }} aria-hidden />
              {kurs}
            </p>
          )}
          <h1 className="seitentitel">{titel}</h1>
          <p className="mt-3 flex flex-wrap gap-2">
            <a href={`/api/datei/${t.material_id}`} target="_blank" className="knopf-2 !py-1.5">Original öffnen</a>
            {t.status === "fertig" && (
              <Link href={`/lernen/${t.id}/druck`} className="knopf-2 !py-1.5">Als PDF</Link>
            )}
            {t.status === "fertig" && tab === "zusammenfassung" && <Vorlesen />}
          </p>
        </div>

        {t.status !== "fertig" ? (
          <div className="karte flex flex-col gap-2">
            <p>Status: {STATUS_TEXT[t.status]}</p>
            {t.fehler && <p className="text-sm text-zinc-500">{t.fehler}</p>}
            <p className="text-sm text-zinc-500">Der Lernlauf schaut jede Stunde nach. Du musst nichts tun.</p>
          </div>
        ) : (
          <>
            <nav style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }} className="sticky top-2 z-10 grid gap-1 rounded-2xl border border-zinc-200 bg-white/90 p-1 shadow-sm backdrop-blur-xl sm:top-16 lg:top-3 dark:border-zinc-800 dark:bg-zinc-900/90">
              {tabs.map(([k, label]) => (
                <Link
                  key={k}
                  href={`?tab=${k}`}
                  className={`rounded-xl px-2 py-2 text-center text-sm transition-colors ${tab === k ? "bg-accent-600 font-semibold text-white shadow-sm dark:bg-accent-500" : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"}`}
                >
                  {label}
                </Link>
              ))}
            </nav>
            {tab === "zusammenfassung" && <LernzeitMesser kursId={t.course_id} />}
            {tab === "zusammenfassung" && (
              <div className="flex flex-col gap-4 xl:flex-row-reverse xl:items-start">
                {inhalt.length >= 3 && (
                  <details open className="karte group !p-0 xl:sticky xl:top-24 xl:w-64 xl:shrink-0">
                    <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                      Inhalt
                      <svg viewBox="0 0 20 20" className="h-4 w-4 text-zinc-400 transition-transform group-open:rotate-180" aria-hidden>
                        <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </summary>
                    <ol className="flex flex-col border-t border-zinc-100 px-2 py-2 text-sm dark:border-zinc-800">
                      {inhalt.map((a) => (
                        <li key={a.id}>
                          <a href={`#${a.id}`} className="block truncate rounded-lg px-2 py-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100">
                            {a.titel}
                          </a>
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
                <article data-vorlesen className="prosa karte min-w-0 flex-1 !p-5 sm:!p-7" dangerouslySetInnerHTML={{ __html: markdown(t.zusammenfassung ?? "", begriffe) }} />
              </div>
            )}
            {tab === "katalog" && <Abfrage themaId={t.id} kursId={t.course_id} karten={kartenHtml(katalog.map((f) => ({ ...f, stelleThemaId: f.stelle_thema })), begriffe)} />}
            {tab === "aufgaben" && <Abfrage themaId={t.id} kursId={t.course_id} karten={kartenHtml(aufgaben.map(aufgabeAlsKarte), begriffe)} />}
          </>
        )}
        {fach && tab === "zusammenfassung" && <WeiterZurueck fach={fach} ist={(s) => s.art === "thema" && s.id === t.id} />}
        {!istMitglied(user) && (
          <form action={themaLoeschen} className="mt-6">
            <input type="hidden" name="id" value={t.id} />
            <button className="text-xs text-zinc-400 underline">Thema entfernen</button>
          </form>
        )}
      </main>
    </>
  );
}
