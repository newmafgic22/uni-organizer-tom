import { Chips } from "@/components/Auswahl";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { fachVon, ladeFaecher } from "@/lib/gliederung";
import { kurz, kursFarbe } from "@/lib/farben";
import { hatFormeln, pruefeFormeln, type Formelsammlung } from "@/lib/formeln";
import { FormelListe, type FormelAnzeige } from "@/components/FormelListe";
import { markdown, textHtml } from "@/lib/markdown";
import { hatSpickzettel } from "@/lib/spickzettel";

export const dynamic = "force-dynamic";

/** Formelsammlung je Fach: Formel, Bedeutung, wann man sie braucht, Rechenbeispiel und Übungsaufgabe */
export default async function Formeln({ searchParams }: { searchParams: Promise<{ kurs?: string; q?: string; sort?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const faecher = (await ladeFaecher(supabase).catch(() => [])).filter((f) => hatFormeln(f.name) && !/finanzmathematik/i.test(f.name));
  const fach = (sp.kurs ? fachVon(faecher, sp.kurs) : undefined) ?? faecher[0];
  let sammlung: Formelsammlung | null = null;
  if (fach) {
    const { data } = await supabase.from("courses").select("formeln").in("id", fach.kursIds);
    sammlung = (data ?? []).map((k) => pruefeFormeln(k.formeln)).find(Boolean) ?? null;
  }
  const anzahl = sammlung?.gruppen.reduce((a, g) => a + g.formeln.length, 0) ?? 0;
  // auf dem Server zu HTML rendern (KaTeX), Suche und Sortierung laufen im Browser
  let nr = 0;
  const anzeige: FormelAnzeige[] = (sammlung?.gruppen ?? []).flatMap((g, gi) =>
    g.formeln.map((f, fi) => ({
      gi,
      fi,
      nr: ++nr,
      gruppe: g.titel,
      name: f.name,
      text: [f.name, f.zeichen, f.wann, f.falle, f.formel.replace(/\\[a-zA-Z]+/g, " ")].filter(Boolean).join(" "),
      formelHtml: markdown("$$" + f.formel + "$$"),
      zeichenHtml: f.zeichen ? textHtml(f.zeichen) : undefined,
      wannHtml: f.wann ? textHtml(`**Wann?** ${f.wann}`) : undefined,
      falleHtml: f.falle ? textHtml(`⚠ ${f.falle}`) : undefined,
      beispiel: f.beispiel
        ? { aufgabeHtml: textHtml(f.beispiel.aufgabe), schritteHtml: f.beispiel.schritte.map((x) => textHtml(x)), ergebnisHtml: textHtml(`Ergebnis: ${f.beispiel.ergebnis}`) }
        : undefined,
      uebung: !!f.uebung,
      thema: f.thema,
      alt: f.alt,
    })),
  );

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 print:hidden">← Lernen</Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="seitentitel">Formelsammlung{fach ? ` ${kurz(fach.name)}` : ""}</h1>
            {anzahl > 0 && <p className="mt-1 text-sm text-zinc-500">{anzahl} Formeln mit Erklärung, Rechenbeispiel und Übungsaufgabe.</p>}
          </div>
          {fach && (
            <div className="flex flex-wrap gap-2 print:hidden">
              <Link href={`/lernen/rechnen?kurs=${fach.id}`} className="knopf">
                🧮 Rechentrainer
              </Link>
              {hatSpickzettel(fach.name) && (
                <Link href={`/lernen/spickzettel?kurs=${fach.id}`} className="knopf-2">
                  Spickzettel drucken
                </Link>
              )}
            </div>
          )}
        </div>

        {faecher.length > 1 && (
          <div className="print:hidden">
            <Chips
              name="Fach"
              gewaehlt={[fach?.id ?? ""]}
              optionen={faecher.map((f) => ({
                wert: f.id,
                text: (
                  <>
                    <span className="h-2 w-2 rounded-full" style={{ background: kursFarbe(f.name) }} aria-hidden />
                    {kurz(f.name)}
                  </>
                ),
                href: `/lernen/formeln?kurs=${f.id}`,
              }))}
            />
          </div>
        )}

        {!sammlung ? (
          <p className="karte text-sm text-zinc-500">
            Die Formelsammlung für {fach ? kurz(fach.name) : "dieses Fach"} wird gerade aus den Zusammenfassungen und Altklausuren erstellt. Schau in einer Weile nochmal rein.
            {fach && (
              <>
                {" "}
                Den <Link href={`/lernen/rechnen?kurs=${fach.id}`} className="text-accent-600 underline">Rechentrainer</Link> mit den Übungs- und Altklausuraufgaben kannst du schon benutzen.
              </>
            )}
          </p>
        ) : (
          fach && (
            <FormelListe
              formeln={anzeige}
              gruppen={sammlung.gruppen.map((g) => g.titel)}
              klausuren={sammlung.zaehlung?.klausuren ?? null}
              fachId={fach.id}
              startFrage={sp.q ?? ""}
              startSortierung={sp.sort === "klausur" ? "klausur" : "vorlesung"}
            />
          )
        )}
      </main>
    </>
  );
}

