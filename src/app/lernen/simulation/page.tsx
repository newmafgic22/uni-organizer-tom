import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Simulation } from "@/components/Simulation";
import type { Karte } from "@/components/Abfrage";
import { requireUser } from "@/lib/supabase/server";
import { anzeigeName, klausurFuer, kurzTitel, type KatalogFrage } from "@/lib/lernen";
import type { Termin } from "@/lib/ical";
import { probeAuswahl } from "@/lib/probeklausur";
import { kartenHtml } from "@/lib/karten";
import { simUmfang } from "@/lib/simulation";
import { steckbriefFuer } from "@/lib/steckbrief";
import { ladeMitglieder } from "@/lib/gruppeDaten";
import { SimEinladen } from "@/components/SimEinladen";
import { fachVon, ladeFaecher } from "@/lib/gliederung";
import { GVWL_MINUTEN, GVWL_PROBEKLAUSUREN, gvwlKarten, istGvwl } from "@/lib/gvwlProbeklausuren";

export const dynamic = "force-dynamic";

/** Prüfungs-Simulation unter Klausurbedingungen: echte Dauer, keine Hilfen, Note am Ende. Allein oder gemeinsam (?runde=). */
export default async function SimulationSeite({ searchParams }: { searchParams: Promise<{ kurs?: string; runde?: string; kurz?: string; nr?: string }> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireUser();
  if (!user) notFound();

  let kursId = sp.kurs;
  type Runde = { id: string; start_at: string | null; minuten: number; karten: { t: string; n: number }[] };
  let runde: Runde | null = null;
  if (sp.runde) {
    const { data } = await supabase.from("sim_runden").select("id, course_id, start_at, minuten, karten").eq("id", sp.runde).maybeSingle();
    if (!data) notFound();
    runde = data as unknown as Runde;
    kursId = data.course_id;
  }
  if (!kursId) notFound();
  const { data: k } = await supabase.from("courses").select("id, name, klausur_info").eq("id", kursId).maybeSingle();
  if (!k) notFound();
  const fach = anzeigeName(k.name);
  // alle Kurse des Fachs (Vorlesung + Übung)
  const fachKurse = fachVon(await ladeFaecher(supabase).catch(() => []), kursId)?.kursIds ?? [kursId];
  const { data } = await supabase.from("lernthemen").select("id, titel, katalog").in("course_id", fachKurse).eq("status", "fertig");
  const themen = (data ?? []).map((t) => ({ id: t.id as string, titel: kurzTitel(t.titel), katalog: (t.katalog ?? []) as KatalogFrage[]}));

  // echte Klausurdauer: Portal2-Anmeldung, sonst Steckbrief
  const { data: pr } = await supabase.from("pruefungstermine").select("titel, beginn, ende").eq("angemeldet", true).not("ende", "is", null);
  const anm = (pr ?? []).find((p) => klausurFuer(k.name, [{ titel: p.titel } as Termin]));
  const echt = (anm ? Math.round((Date.parse(anm.ende) - Date.parse(anm.beginn)) / 60000) : 0) || steckbriefFuer(fach)?.klausurMinuten || 90;
  const kurz = sp.kurz === "1";

  let auswahl: { frage: KatalogFrage; themaId: string; nr: number; thema: string }[];
  let minuten: number;
  if (runde) {
    const nachId = new Map(themen.map((t) => [t.id, t]));
    auswahl = runde.karten.flatMap((r) => {
      const t = nachId.get(r.t);
      const f = t?.katalog[r.n];
      return t && f ? [{ frage: f, themaId: t.id, nr: r.n, thema: t.titel }] : [];
    });
    minuten = runde.minuten;
  } else {
    const n = simUmfang(fach, echt);
    auswahl = probeAuswahl(themen, `${echt} Minuten. ${k.klausur_info ?? ""}`, kurz ? Math.ceil(n / 2) : n).karten;
    minuten = kurz ? Math.ceil(echt / 2) : echt;
  }
  // GVWL: feste Probeklausuren im echten Format (11 MC 1 aus 4 + 4 Zahl-Aufgaben je Teil), keine offenen Fragen
  const gvwl = istGvwl(k.name);
  const gvwlNr = gvwl ? Number(runde?.karten[0]?.t.match(/^gvwl:(\d)$/)?.[1] ?? sp.nr) || 1 : 0;
  if (gvwl) minuten = runde?.minuten ?? GVWL_MINUTEN;
  const karten: Karte[] = gvwl
    ? kartenHtml(gvwlKarten(gvwlNr, k.id).map((x) => ({ ...x, themaId: `gvwl:${gvwlNr}` })))
    : kartenHtml(auswahl.map((x) => ({ ...x.frage, themaId: x.themaId, nr: x.nr, thema: x.thema, kursId: k.id, art: "katalog" as const })));
  const mitglieder = await ladeMitglieder(supabase, user.id);

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <div>
          <h1 className="seitentitel">Prüfungs-Simulation</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {fach} · {runde ? "gemeinsam" : gvwl ? `Probeklausur ${gvwlNr} im echten Format, ${GVWL_MINUTEN} Minuten` : kurz ? "halbe Klausur" : "so lang wie die echte Klausur"}
          </p>
        </div>
        {!runde && (
          <div className="flex flex-wrap gap-2 text-sm">
            {gvwl ? (
              GVWL_PROBEKLAUSUREN.map((x) => (
                <a key={x.nr} href={`/lernen/simulation?kurs=${k.id}&nr=${x.nr}`} className={`chip !px-3 !py-1.5 ${x.nr === gvwlNr ? "!bg-accent-600 !text-white" : ""}`}>
                  {x.titel}
                </a>
              ))
            ) : (
              <>
                <a href={`/lernen/simulation?kurs=${k.id}`} className={`chip !px-3 !py-1.5 ${!kurz ? "!bg-accent-600 !text-white" : ""}`}>
                  Ganze Klausur ({echt} min)
                </a>
                <a href={`/lernen/simulation?kurs=${k.id}&kurz=1`} className={`chip !px-3 !py-1.5 ${kurz ? "!bg-accent-600 !text-white" : ""}`}>
                  Halbe Klausur ({Math.ceil(echt / 2)} min)
                </a>
              </>
            )}
            {mitglieder.length > 1 && <SimEinladen kursId={k.id} anzahl={karten.length} minuten={minuten} nr={gvwl ? gvwlNr : undefined} />}
          </div>
        )}
        {karten.length ? (
          <Simulation
            karten={karten}
            minuten={minuten}
            kursId={k.id}
            fach={fach}
            runde={runde ? { id: runde.id, startAt: runde.start_at, personen: mitglieder.map((m) => ({ id: m.id, name: m.name })), ichId: user.id } : undefined}
          />
        ) : (
          <p className="karte text-sm text-zinc-500">Für diesen Kurs ist noch kein Lernmaterial fertig.</p>
        )}
      </main>
    </>
  );
}
