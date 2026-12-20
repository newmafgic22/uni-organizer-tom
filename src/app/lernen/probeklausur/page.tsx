import Link from "next/link";
import { EinfachDropdown } from "@/components/Auswahl";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Abfrage, type Karte } from "@/components/Abfrage";
import { requireUser } from "@/lib/supabase/server";
import { anzeigeName, klausurFuer, kurzTitel, type KatalogFrage } from "@/lib/lernen";
import type { Termin } from "@/lib/ical";
import { probeAuswahl } from "@/lib/probeklausur";
import { fachGewichte } from "@/lib/kalibrierungDaten";
import { besitzerVon } from "@/lib/allowed";
import { kartenHtml } from "@/lib/karten";
import { fachVon, ladeFaecher } from "@/lib/gliederung";
import { festeKarten, festeKlausur, festesFach, type FestesFach } from "@/lib/festeKlausuren";

export const dynamic = "force-dynamic";

export default async function Probeklausur({ searchParams }: { searchParams: Promise<{ kurs?: string; n?: string; nr?: string }> }) {
  const { kurs, n, nr } = await searchParams;
  if (!kurs) notFound();
  const { supabase, user } = await requireUser();
  const { data: k } = await supabase.from("courses").select("id, name, klausur_info").eq("id", kurs).maybeSingle();
  if (!k) notFound();
  const fest = festesFach(k.name);
  // zusaetzlich (z. B. WiPäd): ohne Nummer die zufällige Probeklausur, die echten Klausuren stehen im Menü daneben
  if (fest && (!fest.zusaetzlich || Number(nr) > 0)) return <FesteProbeklausur fach={fest} kursId={k.id} name={k.name} nr={Number(nr) || 1} />;
  const fachKurse = fachVon(await ladeFaecher(supabase).catch(() => []), kurs)?.kursIds ?? [kurs];
  const { data } = await supabase.from("lernthemen").select("id, titel, art, katalog").in("course_id", fachKurse).eq("status", "fertig");
  const themen = (data ?? []).map((t) => ({ id: t.id, titel: kurzTitel(t.titel), art: t.art as string | null, katalog: (t.katalog ?? []) as KatalogFrage[] }));
  // echte Klausurdauer aus der Portal2-Anmeldung (z. B. Quantitative Methoden: 45 Minuten) hat Vorrang
  const { data: pr } = await supabase.from("pruefungstermine").select("titel, beginn, ende").eq("angemeldet", true).not("ende", "is", null);
  const anm = (pr ?? []).find((p) => klausurFuer(k.name, [{ titel: p.titel } as Termin]));
  const dauer = anm ? Math.round((Date.parse(anm.ende) - Date.parse(anm.beginn)) / 60000) : 0;
  const info = (dauer > 0 ? `${dauer} Minuten. ` : "") + (k.klausur_info ?? "");
  const { karten, minuten, mcBevorzugt } = probeAuswahl(themen, info, Number(n) || 30, Math.random, await fachGewichte(besitzerVon(user) ?? user?.id, k.name, themen));
  const liste: Karte[] = kartenHtml(karten.map((x) => ({ ...x.frage, themaId: x.themaId, nr: x.nr, thema: x.thema, kursId: k.id, stelleThemaId: x.frage.stelle_thema })));

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <h1 className="seitentitel">Probeklausur</h1>
        {fest?.zusaetzlich && (
          <div className="flex flex-wrap gap-2">
            <EinfachDropdown
              name="Klausur"
              wert="0"
              optionen={[
                { wert: "0", text: "Zufällige Probeklausur", href: `/lernen/probeklausur?kurs=${k.id}` },
                ...fest.klausuren.map((p) => ({ wert: String(p.nr), text: p.titel, href: `/lernen/probeklausur?kurs=${k.id}&nr=${p.nr}` })),
              ]}
            />
          </div>
        )}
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

/** Feste Probeklausuren im echten Format des Fachs (Aufbau, Dauer und Bestehensgrenze wie in der Klausur). */
function FesteProbeklausur({ fach, kursId, name, nr }: { fach: FestesFach; kursId: string; name: string; nr: number }) {
  const klausur = festeKlausur(fach, nr);
  const liste: Karte[] = kartenHtml(festeKarten(fach, klausur.nr, kursId));
  const naechste = (klausur.nr % fach.klausuren.length) + 1;
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <h1 className="seitentitel">Probeklausur</h1>
        <div className="flex flex-wrap gap-2">
          <EinfachDropdown
            name="Klausur"
            wert={String(klausur.nr)}
            optionen={[
              ...(fach.zusaetzlich ? [{ wert: "0", text: "Zufällige Probeklausur", href: `/lernen/probeklausur?kurs=${kursId}` }] : []),
              ...fach.klausuren.map((p) => ({ wert: String(p.nr), text: p.titel, href: `/lernen/probeklausur?kurs=${kursId}&nr=${p.nr}` })),
            ]}
          />
        </div>
        <p className="text-sm text-zinc-500">
          {anzeigeName(name)} · {klausur.titel} · Format wie die echte Klausur: {fach.format}. {fach.minuten} Minuten, bestanden ab {fach.bestehen} %.
        </p>
        <Abfrage
          key={`${kursId}:${klausur.nr}`}
          karten={liste}
          kursId={kursId}
          zeitMin={fach.minuten}
          bestehen={fach.bestehen}
          fest
          ende={
            <div className="flex flex-wrap gap-2">
              <a href={`/lernen/probeklausur?kurs=${kursId}&nr=${naechste}`} className="knopf !py-1.5">
                Weiter mit {festeKlausur(fach, naechste).titel}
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
