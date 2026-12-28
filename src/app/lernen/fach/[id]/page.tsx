import Link from "next/link";
import { echteKlausurenFuer } from "@/lib/echteKlausuren";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Ring } from "@/components/Ring";
import { Brotkrumen, WeiterZurueck } from "@/components/FachNavi";
import { Vorlesen } from "@/components/Vorlesen";
import { requireUser } from "@/lib/supabase/server";
import { fachVon, ladeFaecher } from "@/lib/gliederung";
import { ladeStand } from "@/lib/fachStand";
import { markdown } from "@/lib/markdown";
import { kurz, kursFarbe } from "@/lib/farben";
import { steckbriefFuer } from "@/lib/steckbrief";
import { Steckbrief, type PruefungInfo } from "@/components/Steckbrief";
import { ladeVerlinker } from "@/lib/glossarDaten";
import { naechstePruefung } from "@/lib/zweittermine";
import { istMitglied } from "@/lib/allowed";
import { hatFormeln } from "@/lib/formeln";
import { hatSpickzettel } from "@/lib/spickzettel";
import { fachDurchsuchen } from "@/lib/fachSucheDaten";
import { FachSuchfeld, FachTreffer } from "@/components/FachSuche";

export const dynamic = "force-dynamic";

export default async function FachSeite({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ q?: string }> }) {
  const { id } = await params;
  const q = ((await searchParams).q ?? "").trim().slice(0, 100);
  const { supabase, user } = await requireUser();
  const [faecher, prozent, termine, eigene, begriffe] = await Promise.all([
    ladeFaecher(supabase),
    ladeStand(supabase),
    // Klausurtermine aus Portal2 (Mitglieder sehen die des Besitzers), eigener Versuch nur aus den eigenen Anmeldungen
    supabase.from("pruefungstermine").select("titel, beginn, ende, raum, form").eq("angemeldet", true),
    supabase.from("pruefungen").select("titel, versuch").eq("user_id", user?.id ?? "").eq("angemeldet", true),
    ladeVerlinker(supabase).catch(() => null),
  ]);
  const fach = fachVon(faecher, id);
  if (!fach) notFound();
  const steckbrief = steckbriefFuer(fach.name);
  let pruefung: PruefungInfo | null = null;
  if (steckbrief) {
    const t = naechstePruefung(fach.name, steckbrief.portal2, (termine.data ?? []) as { titel: string; beginn: string | null; ende: string | null; raum: string | null; form: string | null }[], istMitglied(user));
    const e = ((eigene.data ?? []) as { titel: string; versuch: number | null }[]).find((p) => steckbrief.portal2.test(p.titel));
    if (t) pruefung = { ende: null, raum: null, form: null, ...t, versuch: t.hinweis ? null : (e?.versuch ?? null) };
  }
  const farbe = kursFarbe(fach.name);
  const alle = [...fach.kapitel.flatMap((k) => k.liste), ...fach.rest];
  // Suche im ganzen Fach (?q=): Treffer statt Kapitel-Übersicht
  const treffer = q ? await fachDurchsuchen(supabase, fach, q).catch(() => []) : null;

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Brotkrumen fach={fach} />
        <div className="flex items-center gap-4">
          <Ring wert={prozent(alle)} farbe={farbe} groesse={56} dicke={6}>
            <span className="text-xs">{prozent(alle)}%</span>
          </Ring>
          <div className="min-w-0">
            <h1 className="seitentitel" title={fach.name}>{kurz(fach.name)}</h1>
            <p className="mt-1 text-sm text-zinc-500">
              {fach.kapitel.length ? `${fach.kapitel.length} Kapitel · ` : ""}
              {alle.length} Themen
            </p>
          </div>
        </div>
        {steckbrief && <Steckbrief s={steckbrief} pruefung={pruefung} themen={alle.length} prozent={prozent(alle)} />}
        <div className="flex flex-wrap gap-2">
          {(fach.einleitung || fach.kapitel.length > 0) && <Vorlesen label="Überblick vorlesen" />}
          <Link href={`/lernen/glossar?fach=${encodeURIComponent(kurz(fach.name))}`} className="knopf-2">
            Fachbegriffe
          </Link>
          {hatFormeln(fach.name) && (
            <Link href={`/lernen/formeln?kurs=${fach.id}`} className="knopf-2">
              Formelsammlung
            </Link>
          )}
          {hatSpickzettel(fach.name) && (
            <Link href={`/lernen/spickzettel?kurs=${fach.id}`} className="knopf">
              Spickzettel drucken
            </Link>
          )}
        </div>
        <FachSuchfeld fachId={fach.id} q={q} />
        {treffer ? (
          <FachTreffer treffer={treffer} q={q} fachId={fach.id} />
        ) : (
          <>
            {fach.einleitung && <div data-vorlesen className="prosa karte !p-5 sm:!p-6" dangerouslySetInnerHTML={{ __html: markdown(fach.einleitung, begriffe) }} />}
            {!fach.hatGliederung && (
              <p className="flex items-start gap-2 rounded-2xl border border-accent-200 bg-accent-50 px-4 py-3 text-sm text-accent-900 dark:border-accent-500/30 dark:bg-accent-500/10 dark:text-accent-200">
                <span className="mt-1 h-2 w-2 shrink-0 animate-pulse rounded-full bg-accent-500" aria-hidden />
                <span>Die Kapitel-Übersicht wird gerade vom Lernlauf erstellt (sobald alle Vorlesungen des Fachs fertig sind). Bis dahin findest du hier alle Themen.</span>
              </p>
            )}
            <div data-vorlesen className="grid gap-3 sm:grid-cols-2">
              {fach.kapitel.map((k) => {
                const p = prozent(k.liste);
                return (
                  <Link key={k.nr} href={`/lernen/fach/${fach.id}/${k.nr}`} className="karte karte-link group flex flex-col gap-2">
                    <div className="flex items-start gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm font-bold text-white" style={{ background: farbe }}>
                        {k.nr}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h2 className="font-semibold leading-snug group-hover:text-accent-600 dark:group-hover:text-accent-400">{k.titel}</h2>
                        <p data-vorlesen-aus className="text-xs text-zinc-500">{k.liste.length} Themen</p>
                      </div>
                    </div>
                    {k.kurz && <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{k.kurz}</p>}
                    <span className="balken mt-auto h-1.5 w-full" title={`${p} % der Fragen sitzen`}>
                      <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${p}%`, background: farbe }} />
                    </span>
                  </Link>
                );
              })}
            </div>
            {fach.rest.length > 0 && (
              <section className="karte flex flex-col gap-1">
                <h2 className="abschnitt pb-1">{fach.kapitel.length ? "Weitere Themen" : "Alle Themen"}</h2>
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {fach.rest.map((t) => (
                    <li key={t.id}>
                      <Link href={`/lernen/${t.id}`} className="block truncate py-2 hover:text-accent-600 dark:hover:text-accent-400">{t.titel}</Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
        <div className="flex flex-wrap gap-2">
          <Link href={`/lernen/wiederholen?neu=1&kurs=${fach.id}`} className="knopf">Fach üben</Link>
          <Link href={`/lernen/karteikarten?fach=${fach.id}`} className="knopf-2">🗂️ Karteikarten</Link>
          <Link href={`/lernen/probeklausur?kurs=${fach.id}`} className="knopf-2">Probeklausur</Link>
          {echteKlausurenFuer(fach.name).map((e) => (
            <span key={e.id} className="contents">
              {e.eintragen && <Link href={e.eintragen} className="knopf-2">Meine Klausur auswerten</Link>}
              <Link href={`/lernen/kalibrierung?klausur=${e.id}`} className="knopf-2">Vorbereitung vs. Klausur</Link>
              {e.eintragen && <Link href={`/lernen/klausur-vergleich?klausur=${e.id}`} className="knopf-2">Klausur-Vergleich</Link>}
            </span>
          ))}
          <Link href={`/lernen/kurs/${fach.id}/druck`} className="knopf-2">Lernzettel (PDF)</Link>
        </div>
        <WeiterZurueck fach={fach} ist={(s) => s.art === "start"} />
      </main>
    </>
  );
}
