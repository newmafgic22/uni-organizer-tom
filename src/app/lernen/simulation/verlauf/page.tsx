import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { festeTitel, ladeSimVerlauf } from "@/lib/simVerlaufDaten";
import { datumKurz, klausurName, notenSchnitt, prozentVon, schnittText, schwachstellen, trend, verlaufPunkte } from "@/lib/simVerlauf";
import { noteText, notenFarbe } from "@/lib/noten";
import { SimVerlaufChart } from "@/components/SimVerlaufChart";

export const dynamic = "force-dynamic";

/** Verlauf aller Prüfungs-Simulationen einer Person: Notenschnitt, Fortschritt je Fach, Schwachstellen, alle Versuche */
export default async function SimVerlauf({ searchParams }: { searchParams: Promise<{ wer?: string; fach?: string }> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireUser();
  if (!user) notFound();
  const d = await ladeSimVerlauf(supabase, user.id);
  const person = d.personen.find((p) => p.id === sp.wer) ?? d.personen.find((p) => p.id === user.id) ?? d.personen[0];
  const ich = person.id === user.id;
  const alle = d.sims.filter((s) => s.user_id === person.id);
  const faecher = [...new Map(alle.flatMap((s) => (d.fachVon(s) ? [[d.fachVon(s)!.id, d.fachVon(s)!] as const] : []))).values()].sort((a, b) => a.kurz.localeCompare(b.kurz));
  const fach = faecher.find((f) => f.id === sp.fach) ?? null;
  const sims = fach ? alle.filter((s) => d.fachVon(s)?.id === fach.id) : alle;
  const schnitt = notenSchnitt(alle, d.fachName);
  const schwach = schwachstellen(sims, (x) => d.themaVon(x)).slice(0, 8);
  const link = (q: { wer?: string; fach?: string | null }) => {
    const u = new URLSearchParams();
    const w = q.wer ?? person.id;
    if (w !== user.id) u.set("wer", w);
    const f = q.fach === undefined ? fach?.id : q.fach;
    if (f) u.set("fach", f);
    const s = u.toString();
    return `/lernen/simulation/verlauf${s ? `?${s}` : ""}`;
  };
  const chartFaecher = fach ? [fach] : faecher;

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="seitentitel">Simulationen: Verlauf</h1>
            <p className="mt-1 text-sm text-zinc-500">Alle Prüfungs-Simulationen mit Prognose-Note, Fortschritt und Schwachstellen.</p>
          </div>
          {d.personen.length > 1 && (
            <Link href="/lernen/simulation/vergleich" className="knopf-2 !py-1.5">
              Vergleich {d.personen.map((p) => (p.ich ? "du" : p.name)).join(" und ")}
            </Link>
          )}
        </div>

        {d.personen.length > 1 && (
          <div className="flex flex-wrap gap-2 text-sm" role="tablist" aria-label="Person">
            {d.personen.map((p) => (
              <Link key={p.id} href={link({ wer: p.id, fach: null })} className={`chip !px-3 !py-1.5 ${p.id === person.id ? "!bg-accent-600 !text-white" : ""}`} aria-selected={p.id === person.id} role="tab">
                {p.ich ? "Du" : p.name}
              </Link>
            ))}
          </div>
        )}

        {!alle.length ? (
          <p className="karte text-sm text-zinc-500">
            {ich ? "Du hast noch keine Prüfungs-Simulation geschrieben." : `${person.name} hat noch keine Prüfungs-Simulation geschrieben.`} Starten kannst du sie unter Lernen beim jeweiligen Fach.
          </p>
        ) : (
          <>
            {/* Notenschnitt */}
            <section className="karte flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="abschnitt">Notenschnitt der Simulationen</h2>
                <span className="text-xs text-zinc-500">Prognose-Noten am Ende jeder Simulation, keine echten Noten</span>
              </div>
              <div className="flex flex-wrap items-end gap-6">
                <div>
                  <div className={`text-4xl font-bold tabular-nums ${schnitt.gesamt !== null ? notenFarbe(schnitt.gesamt) : ""}`}>{schnittText(schnitt.gesamt)}</div>
                  <div className="text-xs text-zinc-500">gesamt, jedes Fach zählt gleich · {schnitt.anzahl} Simulationen</div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-zinc-500">
                    <tr>
                      <th className="py-1 pr-3 font-medium">Fach</th>
                      <th className="py-1 pr-3 text-right font-medium">Schnitt</th>
                      <th className="py-1 pr-3 text-right font-medium">Beste</th>
                      <th className="py-1 pr-3 text-right font-medium">Letzte</th>
                      <th className="py-1 pr-3 text-right font-medium">Trend</th>
                      <th className="py-1 text-right font-medium">Versuche</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schnitt.faecher.map((f) => {
                      const info = faecher.find((x) => x.kurz === f.fach);
                      const tr = trend(verlaufPunkte(alle.filter((s) => d.fachName(s) === f.fach)));
                      return (
                        <tr key={f.fach} className="border-t border-zinc-100 dark:border-zinc-800">
                          <td className="py-1.5 pr-3">
                            {info ? (
                              <Link href={link({ fach: info.id })} className="hover:text-accent-600">
                                {f.fach}
                              </Link>
                            ) : (
                              f.fach
                            )}
                          </td>
                          <td className={`py-1.5 pr-3 text-right font-semibold tabular-nums ${notenFarbe(f.schnitt)}`}>{schnittText(f.schnitt)}</td>
                          <td className="py-1.5 pr-3 text-right tabular-nums">{noteText(f.beste)}</td>
                          <td className="py-1.5 pr-3 text-right tabular-nums">{noteText(f.letzte)}</td>
                          <td className="py-1.5 pr-3 text-right text-xs text-zinc-500">{tr === null ? "–" : tr < -0.05 ? `besser (${schnittText(tr)})` : tr > 0.05 ? `schlechter (+${schnittText(tr)})` : "gleich"}</td>
                          <td className="py-1.5 text-right tabular-nums text-zinc-500">{f.anzahl}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {alle.length > schnitt.faecher.reduce((a, f) => a + f.anzahl, 0) && (
                <p className="text-xs text-zinc-500">Einige Simulationen gehören zu keinem Fach mehr und zählen nicht im Schnitt.</p>
              )}
            </section>

            {/* Fach-Auswahl */}
            {faecher.length > 1 && (
              <div className="flex flex-wrap gap-2 text-sm">
                <Link href={link({ fach: null })} className={`chip !px-3 !py-1.5 ${!fach ? "!bg-accent-600 !text-white" : ""}`}>
                  Alle Fächer
                </Link>
                {faecher.map((f) => (
                  <Link key={f.id} href={link({ fach: f.id })} className={`chip !px-3 !py-1.5 ${fach?.id === f.id ? "!bg-accent-600 !text-white" : ""}`}>
                    {f.kurz}
                  </Link>
                ))}
              </div>
            )}

            {/* Fortschritt je Fach */}
            <section className="karte flex flex-col gap-5">
              <h2 className="abschnitt">Fortschritt je Fach</h2>
              <div className="grid gap-6 md:grid-cols-2">
                {chartFaecher.map((f) => (
                  <SimVerlaufChart
                    key={f.id}
                    titel={f.kurz}
                    reihen={[{ id: person.id, name: ich ? "Du" : person.name, ...person.farbe, punkte: verlaufPunkte(alle.filter((s) => d.fachVon(s)?.id === f.id)) }]}
                  />
                ))}
              </div>
            </section>

            {/* Schwachstellen */}
            <section className="karte flex flex-col gap-2">
              <h2 className="abschnitt">Schwachstellen{fach ? ` in ${fach.kurz}` : ""}</h2>
              <p className="text-xs text-zinc-500">Themen, bei denen in den Simulationen die meisten Punkte verloren gehen (ab 2 Fragen).</p>
              {schwach.length ? (
                schwach.map((x) => (
                  <div key={x.thema} className="flex items-center gap-3 text-sm">
                    <span className="min-w-0 flex-1 truncate" title={x.thema}>
                      {x.thema}
                    </span>
                    <span className="balken h-2 w-24 sm:w-40" aria-hidden>
                      <span className="absolute inset-y-0 left-0 rounded-full bg-red-500" style={{ width: `${x.quote}%` }} />
                    </span>
                    <span className="w-40 text-right tabular-nums text-zinc-500">
                      {x.quote} % verloren · {x.fragen} Fragen
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-zinc-500">Noch zu wenig Daten oder keine Punkte verloren.</p>
              )}
              {ich && schwach.length > 0 && (
                <Link href="/lernen/wiederholen?schwach=1" className="knopf-2 mt-1 self-start !py-1.5">
                  Schwächen üben
                </Link>
              )}
            </section>

            {/* Alle Versuche */}
            <section className="karte flex flex-col gap-1">
              <h2 className="abschnitt mb-1">Alle Versuche{fach ? ` in ${fach.kurz}` : ""}</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-zinc-500">
                    <tr>
                      <th className="py-1 pr-3 font-medium">Datum</th>
                      <th className="py-1 pr-3 font-medium">Fach</th>
                      <th className="py-1 pr-3 font-medium">Klausur</th>
                      <th className="py-1 pr-3 text-right font-medium">Punkte</th>
                      <th className="py-1 text-right font-medium">Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sims.map((s) => (
                      <tr key={s.id} className="border-t border-zinc-100 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50">
                        <td className="py-1.5 pr-3 tabular-nums whitespace-nowrap">
                          <Link href={`/lernen/simulation/verlauf/${s.id}`} className="font-medium text-accent-600 hover:underline dark:text-accent-400">
                            {datumKurz(s.created_at)}
                          </Link>
                        </td>
                        <td className="py-1.5 pr-3">{d.fachName(s) ?? "–"}</td>
                        <td className="py-1.5 pr-3 text-zinc-500">
                          {klausurName(s.details, festeTitel)}
                          {s.runde_id ? " · gemeinsam" : ""}
                        </td>
                        <td className="py-1.5 pr-3 text-right tabular-nums whitespace-nowrap">
                          {String(s.punkte).replace(".", ",")}/{s.gesamt} ({Math.round(prozentVon(s))} %)
                        </td>
                        <td className={`py-1.5 text-right font-semibold tabular-nums ${notenFarbe(s.note)}`}>{noteText(s.note)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}
