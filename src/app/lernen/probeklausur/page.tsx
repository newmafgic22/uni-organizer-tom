import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Abfrage, type Karte } from "@/components/Abfrage";
import { requireUser } from "@/lib/supabase/server";
import { anzeigeName, klausurFuer, kurzTitel, type KatalogFrage } from "@/lib/lernen";
import type { Termin } from "@/lib/ical";
import { probeAuswahl } from "@/lib/probeklausur";
import { kartenHtml } from "@/lib/karten";
import { fachVon, ladeFaecher } from "@/lib/gliederung";
import { GVWL_BESTEHEN, GVWL_MINUTEN, GVWL_PROBEKLAUSUREN, gvwlKlausur, istGvwl } from "@/lib/gvwlProbeklausuren";

export const dynamic = "force-dynamic";

export default async function Probeklausur({ searchParams }: { searchParams: Promise<{ kurs?: string; n?: string; nr?: string }> }) {
  const { kurs, n, nr } = await searchParams;
  if (!kurs) notFound();
  const { supabase } = await requireUser();
  const { data: k } = await supabase.from("courses").select("id, name, klausur_info").eq("id", kurs).maybeSingle();
  if (!k) notFound();
  if (istGvwl(k.name)) return <GvwlProbeklausur kursId={k.id} name={k.name} nr={Number(nr) || 1} />;
  const fachKurse = fachVon(await ladeFaecher(supabase).catch(() => []), kurs)?.kursIds ?? [kurs];
  const { data } = await supabase.from("lernthemen").select("id, titel, katalog").in("course_id", fachKurse).eq("status", "fertig");
  const themen = (data ?? []).map((t) => ({ id: t.id, titel: kurzTitel(t.titel), katalog: (t.katalog ?? []) as KatalogFrage[] }));
  // echte Klausurdauer aus der Portal2-Anmeldung (z. B. Quantitative Methoden: 45 Minuten) hat Vorrang
  const { data: pr } = await supabase.from("pruefungstermine").select("titel, beginn, ende").eq("angemeldet", true).not("ende", "is", null);
  const anm = (pr ?? []).find((p) => klausurFuer(k.name, [{ titel: p.titel } as Termin]));
  const dauer = anm ? Math.round((Date.parse(anm.ende) - Date.parse(anm.beginn)) / 60000) : 0;
  const info = (dauer > 0 ? `${dauer} Minuten. ` : "") + (k.klausur_info ?? "");
  const { karten, minuten, mcBevorzugt } = probeAuswahl(themen, info, Number(n) || 30);
  const liste: Karte[] = kartenHtml(karten.map((x) => ({ ...x.frage, themaId: x.themaId, nr: x.nr, thema: x.thema, kursId: k.id, stelleThemaId: x.frage.stelle_thema })));

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <h1 className="seitentitel">Probeklausur</h1>
        <p className="text-sm text-zinc-500">
          {anzeigeName(k.name)} · {liste.length} Fragen aus {themen.length} Themen · {minuten} Minuten{mcBevorzugt ? " · vor allem Multiple Choice wie in der Klausur" : ""}.
          Offene Fragen bewertest du selbst ehrlich, MC wird automatisch bewertet. Bestanden ab 50 %.{" "}
          Für echte Klausurbedingungen mit Note: <Link href={`/lernen/simulation?kurs=${k.id}`} className="font-medium text-accent-600 hover:underline dark:text-accent-400">Prüfungs-Simulation</Link>.
        </p>
        {liste.length ? (
          <Abfrage
            karten={liste}
            zeitMin={minuten}
            bestehen={50}
            ende={
              <div className="flex flex-wrap gap-2">
                <a href={`/lernen/probeklausur?kurs=${k.id}`} className="knopf !py-1.5">
                  Neue Probeklausur
                </a>
                <a href={`/lernen/wiederholen?kurs=${k.id}`} className="knopf-2 !py-1.5">
                  Fehler wiederholen
                </a>
              </div>
            }
          />
        ) : (
          <p className="karte text-sm text-zinc-500">Für diesen Kurs ist noch kein Lernmaterial fertig.</p>
        )}
      </main>
    </>
  );
}

/** GVWL: fünf feste Probeklausuren im echten Format (je 15 Mikro/Makro, 11 MC + 4 Rechenaufgaben, 120 Minuten). */
function GvwlProbeklausur({ kursId, name, nr }: { kursId: string; name: string; nr: number }) {
  const klausur = gvwlKlausur(nr);
  const liste: Karte[] = kartenHtml(
    klausur.aufgaben.map((a, i) => ({
      frage: a.f,
      antwort: a.e,
      afb: 0,
      thema: a.t,
      quelle: `Aufgabe ${i + 1}`,
      kursId,
      nr: i,
      ...(a.o ? { optionen: a.o.map((text, j) => ({ text, richtig: j === a.r })), einzeln: true } : { zahl: { wert: a.z!, toleranz: a.tol } }),
    })),
  );
  const naechste = (klausur.nr % GVWL_PROBEKLAUSUREN.length) + 1;
  const chip = (aktiv: boolean) => `chip !px-3 !py-1.5 ${aktiv ? "!bg-accent-600 !text-white" : ""}`;
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <h1 className="seitentitel">Probeklausur</h1>
        <div className="flex flex-wrap gap-2 text-sm">
          {GVWL_PROBEKLAUSUREN.map((p) => (
            <a key={p.nr} href={`/lernen/probeklausur?kurs=${kursId}&nr=${p.nr}`} className={chip(p.nr === klausur.nr)}>
              {p.titel}
            </a>
          ))}
        </div>
        <p className="text-sm text-zinc-500">
          {anzeigeName(name)} · {klausur.titel} · Format wie die echte Klausur: 30 Aufgaben, zuerst 15 Mikro, dann 15 Makro, je 11 Multiple Choice (genau eine Antwort richtig) und 4
          Rechenaufgaben, bei denen nur das Ergebnis ins Lösungsfeld kommt. Jede Aufgabe 1 Punkt, {GVWL_MINUTEN} Minuten, bestanden ab {GVWL_BESTEHEN} %.
        </p>
        <Abfrage
          key={klausur.nr}
          karten={liste}
          kursId={kursId}
          zeitMin={GVWL_MINUTEN}
          bestehen={GVWL_BESTEHEN}
          fest
          ende={
            <div className="flex flex-wrap gap-2">
              <a href={`/lernen/probeklausur?kurs=${kursId}&nr=${naechste}`} className="knopf !py-1.5">
                Weiter mit Probeklausur {naechste}
              </a>
              <a href={`/lernen/probeklausur?kurs=${kursId}&nr=${klausur.nr}`} className="knopf-2 !py-1.5">
                Diese nochmal
              </a>
            </div>
          }
        />
      </main>
    </>
  );
}
