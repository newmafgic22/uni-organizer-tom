import Link from "next/link";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { fachVon, ladeFaecher } from "@/lib/gliederung";
import { kurz, kursFarbe } from "@/lib/farben";
import { hatFormeln, pruefeFormeln, type Formelsammlung, type Rechnung } from "@/lib/formeln";
import { markdown, textHtml } from "@/lib/markdown";
import { hatSpickzettel } from "@/lib/spickzettel";

export const dynamic = "force-dynamic";

/** Formelsammlung je Fach: Formel, Bedeutung, wann man sie braucht, Rechenbeispiel und Übungsaufgabe */
export default async function Formeln({ searchParams }: { searchParams: Promise<{ kurs?: string }> }) {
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
  let nr = 0;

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
          <div className="flex flex-wrap gap-2 print:hidden">
            {faecher.map((f) => (
              <Link key={f.id} href={`/lernen/formeln?kurs=${f.id}`} className={`chip !px-3 !py-1.5 !text-sm ${f.id === fach?.id ? "!bg-accent-600 !text-white" : ""}`}>
                <span className="h-2 w-2 rounded-full" style={{ background: kursFarbe(f.name) }} aria-hidden />
                {kurz(f.name)}
              </Link>
            ))}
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
          <>
            <nav className="karte flex flex-wrap gap-x-4 gap-y-1 text-sm print:hidden">
              {sammlung.gruppen.map((g, i) => (
                <a key={i} href={`#gruppe-${i}`} className="text-accent-600 hover:underline dark:text-accent-400">
                  {g.titel}
                </a>
              ))}
            </nav>
            {sammlung.gruppen.map((g, gi) => (
              <section key={gi} id={`gruppe-${gi}`} className="flex scroll-mt-20 flex-col gap-3">
                <h2 className="abschnitt pt-2">{g.titel}</h2>
                {g.formeln.map((f, fi) => {
                  nr++;
                  return (
                    <article key={fi} className="karte flex break-inside-avoid flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold">
                          <span className="mr-1.5 text-zinc-400 tabular-nums">{nr}.</span>
                          {f.name}
                        </h3>
                        {f.thema && (
                          <Link href={`/lernen/${f.thema}?tab=zusammenfassung`} className="shrink-0 text-xs text-zinc-500 hover:text-accent-600 print:hidden">
                            📖 im Skript
                          </Link>
                        )}
                      </div>
                      <div className="overflow-x-auto rounded-xl bg-accent-50/60 px-3 py-1 text-center text-lg dark:bg-accent-500/10" dangerouslySetInnerHTML={{ __html: markdown("$$" + f.formel + "$$") }} />
                      {f.zeichen && <div className="text-sm text-zinc-600 dark:text-zinc-300" dangerouslySetInnerHTML={{ __html: textHtml(f.zeichen) }} />}
                      {f.wann && <p className="text-sm" dangerouslySetInnerHTML={{ __html: textHtml(`**Wann?** ${f.wann}`) }} />}
                      {f.falle && <p className="kasten kasten-warnung !m-0 text-sm" dangerouslySetInnerHTML={{ __html: textHtml(`⚠ ${f.falle}`) }} />}
                      {(f.beispiel || f.uebung) && (
                        <div className="flex flex-col gap-2 print:hidden">
                          {f.beispiel && <RechnungBox titel="Rechenbeispiel" r={f.beispiel} />}
                          {f.uebung && fach && (
                            <Link href={`/lernen/rechnen?kurs=${fach.id}&formel=${gi}-${fi}`} className="knopf-2 self-start !py-1.5 text-sm">
                              ✍️ Übungsaufgabe rechnen
                            </Link>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </section>
            ))}
          </>
        )}
      </main>
    </>
  );
}

function RechnungBox({ titel, r }: { titel: string; r: Rechnung }) {
  return (
    <details className="group rounded-xl bg-zinc-50 text-sm dark:bg-zinc-800/60">
      <summary className="cursor-pointer px-3 py-2 font-medium">{titel}</summary>
      <div className="flex flex-col gap-1.5 px-3 pb-3">
        <div dangerouslySetInnerHTML={{ __html: textHtml(r.aufgabe) }} />
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-zinc-600 dark:text-zinc-300">
          {r.schritte.map((s, i) => (
            <li key={i} dangerouslySetInnerHTML={{ __html: textHtml(s) }} />
          ))}
        </ol>
        <p className="font-semibold" dangerouslySetInnerHTML={{ __html: textHtml(`Ergebnis: ${r.ergebnis}`) }} />
      </div>
    </details>
  );
}
