import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { festeTitel, ladeSimVerlauf } from "@/lib/simVerlaufDaten";
import { datumKurz, fachDuelle, klausurName, notenSchnitt, rundenDuelle, schnittText, simRangliste, verlaufPunkte, type FachSchnitt } from "@/lib/simVerlauf";
import { AUSWERT_KLAUSUREN } from "@/lib/klausurAuswertung";
import { noteText, notenFarbe } from "@/lib/noten";
import { SimVerlaufChart } from "@/components/SimVerlaufChart";

export const dynamic = "force-dynamic";

/** Vergleich der Prüfungs-Simulationen (Tom und Fynn): Schnitt und Fortschritt je Fach, Simulations-Duell, gemeinsame Runden */
export default async function SimVergleich() {
  const { supabase, user } = await requireUser();
  if (!user) notFound();
  const d = await ladeSimVerlauf(supabase, user.id);
  const personen = d.personen;
  const ids = personen.map((p) => p.id);
  const nameVon = (id: string) => (id === user.id ? "Du" : personen.find((p) => p.id === id)?.name ?? "Jemand");

  const schnitte: Record<string, FachSchnitt[]> = {};
  const gesamt: Record<string, number | null> = {};
  const anzahl: Record<string, number> = {};
  for (const p of personen) {
    const n = notenSchnitt(
      d.sims.filter((s) => s.user_id === p.id),
      d.fachName,
    );
    schnitte[p.id] = n.faecher;
    gesamt[p.id] = n.gesamt;
    anzahl[p.id] = n.anzahl;
  }
  const faecher = fachDuelle(ids, schnitte);
  const runden = rundenDuelle(d.sims, d.fachName);
  const rang = simRangliste(ids, gesamt, anzahl, faecher, runden);
  const fuehrt = rang.length > 1 && rang[0].punkte > rang[1].punkte ? rang[0].user_id : null;
  const fachInfos = [...new Map(d.sims.flatMap((s) => (d.fachVon(s) ? [[d.fachVon(s)!.kurz, d.fachVon(s)!] as const] : []))).values()].sort((a, b) => a.kurz.localeCompare(b.kurz));

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen/simulation/verlauf" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
          ← Verlauf
        </Link>
        <div>
          <h1 className="seitentitel">Simulationen: Vergleich</h1>
          <p className="mt-1 text-sm text-zinc-500">Prognose-Noten aus den Prüfungs-Simulationen nebeneinander. Alle Versuche und Antworten sind für beide sichtbar.</p>
        </div>

        {personen.length < 2 ? (
          <p className="karte text-sm text-zinc-500">Zum Vergleichen braucht es eine zweite Person in der Gruppe.</p>
        ) : (
          <>
            {/* Simulations-Duell */}
            <section className="karte flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="abschnitt">Simulations-Duell</h2>
                <span className="text-xs text-zinc-500">1 Punkt je Fach mit besserem Schnitt und je gewonnener gemeinsamer Runde</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {rang.map((r, i) => {
                  const p = personen.find((x) => x.id === r.user_id)!;
                  return (
                    <Link
                      key={r.user_id}
                      href={`/lernen/simulation/verlauf${r.user_id === user.id ? "" : `?wer=${r.user_id}`}`}
                      className={`flex items-center gap-3 rounded-2xl p-3 ring-1 transition hover:brightness-105 ${fuehrt === r.user_id ? "bg-accent-50 ring-accent-300 dark:bg-accent-500/10 dark:ring-accent-500/40" : "ring-zinc-200 dark:ring-zinc-800"}`}
                      style={{ ["--c" as string]: p.farbe.hell, ["--cd" as string]: p.farbe.dunkel }}
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--c)] text-lg font-bold text-white dark:bg-[var(--cd)]">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">
                          {nameVon(r.user_id)}
                          {fuehrt === r.user_id && <span className="ml-2 rounded-full bg-accent-600 px-2 py-0.5 text-[11px] font-semibold text-white">führt</span>}
                        </span>
                        <span className="block text-xs text-zinc-500">
                          {r.fachSiege} {r.fachSiege === 1 ? "Fach" : "Fächer"} vorne · {r.rundenSiege} {r.rundenSiege === 1 ? "Runde" : "Runden"} gewonnen · {r.anzahl} Simulationen
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="block text-2xl font-bold tabular-nums">{r.punkte}</span>
                        <span className="block text-[11px] text-zinc-500">Punkte</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>

            <div className="flex flex-wrap gap-2">
              {AUSWERT_KLAUSUREN.map((k) => (
                <Link key={k.id} href={`/lernen/klausur-vergleich?klausur=${k.id}`} className="knopf-2">
                  Echte {k.fach}-Klausur vergleichen
                </Link>
              ))}
            </div>

            {/* Schnitt je Fach nebeneinander */}
            <section className="karte flex flex-col gap-2">
              <h2 className="abschnitt">Notenschnitt je Fach</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-zinc-500">
                    <tr>
                      <th className="py-1 pr-3 font-medium">Fach</th>
                      {personen.map((p) => (
                        <th key={p.id} className="py-1 pr-3 text-right font-medium">
                          {nameVon(p.id)}
                        </th>
                      ))}
                      <th className="py-1 text-right font-medium">Vorne</th>
                    </tr>
                  </thead>
                  <tbody>
                    {faecher.map((f) => (
                      <tr key={f.fach} className="border-t border-zinc-100 dark:border-zinc-800">
                        <td className="py-1.5 pr-3">{f.fach}</td>
                        {personen.map((p) => {
                          const s = schnitte[p.id].find((x) => x.fach === f.fach);
                          return (
                            <td key={p.id} className="py-1.5 pr-3 text-right tabular-nums">
                              {s ? (
                                <>
                                  <b className={notenFarbe(s.schnitt)}>{schnittText(s.schnitt)}</b> <span className="text-xs text-zinc-500">({s.anzahl}×, beste {noteText(s.beste)})</span>
                                </>
                              ) : (
                                <span className="text-zinc-400">–</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="py-1.5 text-right font-medium">{f.sieger ? nameVon(f.sieger) : <span className="text-zinc-400">–</span>}</td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-zinc-200 font-semibold dark:border-zinc-700">
                      <td className="py-1.5 pr-3">Gesamt</td>
                      {personen.map((p) => (
                        <td key={p.id} className={`py-1.5 pr-3 text-right tabular-nums ${gesamt[p.id] !== null ? notenFarbe(gesamt[p.id]!) : ""}`}>
                          {schnittText(gesamt[p.id])}
                        </td>
                      ))}
                      <td />
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-zinc-500">Schnitt der Prognose-Noten, gesamt zählt jedes Fach gleich (keine ECTS-Gewichtung, keine echten Noten).</p>
            </section>

            {/* Fortschritt je Fach nebeneinander */}
            {fachInfos.length > 0 && (
              <section className="karte flex flex-col gap-5">
                <h2 className="abschnitt">Fortschritt je Fach</h2>
                <div className="grid gap-6 md:grid-cols-2">
                  {fachInfos.map((f) => (
                    <SimVerlaufChart
                      key={f.id}
                      titel={f.kurz}
                      reihen={personen
                        .map((p) => ({ id: p.id, name: nameVon(p.id), ...p.farbe, punkte: verlaufPunkte(d.sims.filter((s) => s.user_id === p.id && d.fachName(s) === f.kurz)) }))
                        .filter((r) => r.punkte.length)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Gemeinsame Runden */}
            <section className="karte flex flex-col gap-2">
              <h2 className="abschnitt">Gemeinsam geschrieben</h2>
              {runden.length ? (
                runden.map((r) => (
                  <div key={r.rundeId} className="flex flex-col gap-1 border-t border-zinc-100 pt-2 text-sm first:border-0 first:pt-0 dark:border-zinc-800">
                    <div className="flex flex-wrap justify-between gap-2 text-xs text-zinc-500">
                      <span>
                        {datumKurz(r.am)} · {r.fach ?? "–"}
                      </span>
                      <span>{r.sieger ? `gewonnen: ${nameVon(r.sieger)}` : "unentschieden"}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {r.ergebnisse.map((e) => (
                        <Link key={e.simId} href={`/lernen/simulation/verlauf/${e.simId}`} className="chip !px-3 !py-1.5">
                          {nameVon(e.user_id)}: {String(e.punkte).replace(".", ",")}/{e.gesamt} P. · <b className={`ml-1 ${notenFarbe(e.note)}`}>{noteText(e.note)}</b>
                        </Link>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-zinc-500">Noch keine gemeinsame Simulation. Starten kannst du eine in jeder Prüfungs-Simulation über „Gemeinsam schreiben“.</p>
              )}
            </section>

            {/* Letzte Versuche beider */}
            <section className="karte flex flex-col gap-1">
              <h2 className="abschnitt mb-1">Letzte Versuche</h2>
              {d.sims.slice(0, 12).map((s) => (
                <Link key={s.id} href={`/lernen/simulation/verlauf/${s.id}`} className="flex items-center gap-3 border-t border-zinc-100 py-1.5 text-sm first:border-0 hover:text-accent-600 dark:border-zinc-800">
                  <span className="w-12 shrink-0 font-medium">{nameVon(s.user_id)}</span>
                  <span className="w-24 shrink-0 tabular-nums text-zinc-500">{datumKurz(s.created_at)}</span>
                  <span className="min-w-0 flex-1 truncate">
                    {d.fachName(s) ?? "–"} · {klausurName(s.details, festeTitel)}
                  </span>
                  <b className={`tabular-nums ${notenFarbe(s.note)}`}>{noteText(s.note)}</b>
                </Link>
              ))}
              {!d.sims.length && <p className="text-sm text-zinc-500">Noch keine Simulationen.</p>}
            </section>
          </>
        )}
      </main>
    </>
  );
}
