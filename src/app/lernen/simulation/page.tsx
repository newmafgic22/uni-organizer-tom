import { EinfachDropdown, Segment } from "@/components/Auswahl";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Simulation } from "@/components/Simulation";
import type { Karte } from "@/components/Abfrage";
import { requireUser } from "@/lib/supabase/server";
import { anzeigeName, klausurFuer, kurzTitel, type KatalogFrage } from "@/lib/lernen";
import type { Termin } from "@/lib/ical";
import { probeAuswahl } from "@/lib/probeklausur";
import { fachGewichte } from "@/lib/kalibrierungDaten";
import { besitzerVon } from "@/lib/allowed";
import { kartenHtml } from "@/lib/karten";
import { simSchluessel, simUmfang } from "@/lib/simulation";
import { steckbriefFuer } from "@/lib/steckbrief";
import { ladeMitglieder } from "@/lib/gruppeDaten";
import { SimEinladen } from "@/components/SimEinladen";
import { fachVon, ladeFaecher } from "@/lib/gliederung";
import { FEST_THEMA, festeKarten, festeKlausur, festesFach } from "@/lib/festeKlausuren";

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
  const { data } = await supabase.from("lernthemen").select("id, titel, art, katalog").in("course_id", fachKurse).eq("status", "fertig");
  const themen = (data ?? []).map((t) => ({ id: t.id as string, titel: kurzTitel(t.titel), art: t.art as string | null, katalog: (t.katalog ?? []) as KatalogFrage[]}));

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
    auswahl = probeAuswahl(themen, `${echt} Minuten. ${k.klausur_info ?? ""}`, kurz ? Math.ceil(n / 2) : n, Math.random, await fachGewichte(besitzerVon(user) ?? user?.id, k.name, themen)).karten;
    minuten = kurz ? Math.ceil(echt / 2) : echt;
  }
  // Fächer mit festen Probeklausuren im echten Format (z. B. GVWL, Bildungspsychologie): dieselben Klausuren wie in der Probeklausur
  const festFach = festesFach(k.name);
  const rundeNr = runde?.karten[0]?.t.match(FEST_THEMA)?.[2];
  // zusaetzlich (z. B. WiPäd): feste Klausur nur, wenn gewählt; sonst die zufällige Simulation
  const fest = festFach && (!festFach.zusaetzlich || Number(rundeNr ?? (runde ? 0 : sp.nr)) > 0) ? festFach : null;
  const festNr = fest ? Number(rundeNr ?? sp.nr) || 1 : 0;
  if (fest) minuten = runde?.minuten ?? fest.minuten;
  const karten: Karte[] = fest
    ? kartenHtml(festeKarten(fest, festNr, k.id).map((x) => ({ ...x, themaId: `${fest.kuerzel}:${festNr}` })))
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
            {fach} · {runde ? "gemeinsam" : fest ? `${festeKlausur(fest, festNr).titel} im echten Format, ${fest.minuten} Minuten` : kurz ? "halbe Klausur" : "so lang wie die echte Klausur"}
          </p>
        </div>
        {!runde && (
          <div className="flex flex-wrap gap-2 text-sm">
            {festFach?.zusaetzlich && (
              <EinfachDropdown
                name="Klausur"
                wert={String(festNr)}
                optionen={[
                  { wert: "0", text: "Zufällige Klausur", href: `/lernen/simulation?kurs=${k.id}` },
                  ...festFach.klausuren.map((x) => ({ wert: String(x.nr), text: x.titel, href: `/lernen/simulation?kurs=${k.id}&nr=${x.nr}` })),
                ]}
              />
            )}
            {fest?.zusaetzlich ? null : fest ? (
              <EinfachDropdown
                name="Klausur"
                wert={String(festNr)}
                optionen={fest.klausuren.map((x) => ({ wert: String(x.nr), text: x.titel, href: `/lernen/simulation?kurs=${k.id}&nr=${x.nr}` }))}
              />
            ) : (
              <Segment
                name="Länge"
                wert={kurz ? "kurz" : "ganz"}
                optionen={[
                  { wert: "ganz", text: `Ganze Klausur (${echt} min)`, href: `/lernen/simulation?kurs=${k.id}` },
                  { wert: "kurz", text: `Halbe Klausur (${Math.ceil(echt / 2)} min)`, href: `/lernen/simulation?kurs=${k.id}&kurz=1` },
                ]}
              />
            )}
            {mitglieder.length > 1 && <SimEinladen kursId={k.id} anzahl={karten.length} minuten={minuten} nr={fest ? festNr : undefined} />}
          </div>
        )}
        {karten.length ? (
          <Simulation
            // eigener Zustand je Klausur: beim Wechsel (weiche Navigation) startet die Simulation neu
            key={simSchluessel({ kursId: k.id, runde: runde?.id, festNr: fest ? festNr : 0, kurz })}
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
