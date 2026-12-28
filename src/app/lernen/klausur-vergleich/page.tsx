import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { auswertKlausur, type VergleichSpalte } from "@/lib/klausurAuswertung";
import { ladeKlausurVergleich } from "@/lib/klausurVergleichDaten";
import { datumKurz } from "@/lib/simVerlauf";
import { kursFarbe } from "@/lib/farben";

export const dynamic = "force-dynamic";

const zahl = (n: number) => n.toLocaleString("de-DE");

/** Echte Klausur im Vergleich: Ergebnis aus der Klausur und erster Übungsversuch von Tom und Fynn nebeneinander */
export default async function KlausurVergleichSeite({ searchParams }: { searchParams: Promise<{ klausur?: string }> }) {
  const klausur = auswertKlausur((await searchParams).klausur);
  const { supabase, user } = await requireUser();
  if (!user) notFound();
  const [{ personen, spalten }, { data: kurse }] = await Promise.all([ladeKlausurVergleich(supabase, user.id, klausur), supabase.from("courses").select("id, name")]);
  const kurs = ((kurse ?? []) as { id: string; name: string }[]).find((k) => klausur.kursPasst.test(k.name));
  const nameVon = (id: string) => (id === user.id ? "Du" : personen.find((p) => p.id === id)?.name ?? "Jemand");
  const artText = (s: VergleichSpalte) => (s.art === "klausur" ? "echte Klausur" : "Simulation");
  // Aufgabe für Aufgabe erst nach dem eigenen Versuch, sonst verrät der Vergleich schon etwas
  const selbst = spalten.some((s) => s.userId === user.id);
  const teile = klausur.teile.map((t) => {
    const nr = klausur.aufgaben.flatMap((a, i) => (klausur.teil(a) === t.id ? [i] : []));
    return { ...t, nr };
  });

  return (
    <>
      <Nav />
      <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6 sm:gap-5 sm:px-6 lg:py-10">
        <Link href={kurs ? `/lernen/fach/${kurs.id}` : "/lernen"} className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
          ← {kurs ? klausur.fach : "Lernen"}
        </Link>
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-zinc-500">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: kursFarbe(klausur.fachName) }} aria-hidden />
            {klausur.titel}
          </p>
          <h1 className="seitentitel">Klausur-Vergleich</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Punkte aus der echten Klausur und aus dem ersten Versuch, dieselbe Klausur als Simulation zu schreiben. Sicher bestanden ab {klausur.bestehenPunkte} Punkten.
          </p>
        </div>

        <section className="grid gap-3 sm:grid-cols-2">
          {personen.map((p) => {
            const eigene = spalten.filter((s) => s.userId === p.id);
            return (
              <div key={p.id} className="karte flex flex-col gap-3">
                <h2 className="abschnitt">{nameVon(p.id)}</h2>
                {eigene.map((s) => (
                  <div key={s.art} className="flex items-baseline justify-between gap-3">
                    <span className="text-sm text-zinc-600 dark:text-zinc-300">
                      {s.art === "klausur" ? "Echte Klausur" : `Simulation${s.am ? ` am ${datumKurz(s.am)}` : ""}`}
                    </span>
                    <span className="text-right">
                      <b className="text-2xl tabular-nums">{zahl(s.punkte)}</b> <span className="text-sm text-zinc-500">von {zahl(s.max)}</span>
                      <span className={`block text-xs font-medium ${s.bestanden ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}>
                        {s.bestanden ? "bestanden" : "unter der Grenze"}
                      </span>
                    </span>
                  </div>
                ))}
                {eigene.length === 0 && <p className="text-sm text-zinc-500">{p.ich ? "Du hast diese Klausur noch nicht geschrieben." : "Noch kein Ergebnis zu sehen."}</p>}
              </div>
            );
          })}
        </section>

        <div className="flex flex-wrap gap-2">
          {kurs && (
            <Link href={`/lernen/simulation?kurs=${kurs.id}&nr=${klausur.festNr}`} className={selbst ? "knopf-2" : "knopf"}>
              Als Simulation schreiben
            </Link>
          )}
          <Link href={`/lernen/klausur-auswerten?klausur=${klausur.id}`} className="knopf-2">
            Meine Klausur auswerten
          </Link>
        </div>

        {!selbst ? (
          <p className="karte text-sm text-zinc-600 dark:text-zinc-300">Den Vergleich Aufgabe für Aufgabe siehst du nach deinem eigenen Versuch, damit vorher nichts verraten wird.</p>
        ) : (
          <section className="karte flex flex-col gap-2">
            <h2 className="abschnitt">Aufgabe für Aufgabe</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-zinc-500">
                  <tr>
                    <th className="py-1 pr-3 font-medium">Aufgabe</th>
                    {spalten.map((s) => (
                      <th key={`${s.userId}-${s.art}`} className="px-2 py-1 text-center font-medium">
                        {nameVon(s.userId)}
                        <span className="block font-normal">{artText(s)}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                {teile.map((t) => (
                  <tbody key={t.id}>
                    <tr className="border-t border-zinc-200 bg-zinc-50 font-semibold dark:border-zinc-700 dark:bg-zinc-900/50">
                      <th scope="rowgroup" className="py-1.5 pr-3 text-left">{t.name}</th>
                      {spalten.map((s) => (
                        <td key={`${s.userId}-${s.art}`} className="px-2 py-1.5 text-center tabular-nums">
                          {zahl(t.nr.reduce((x, i) => x + s.je[i], 0))}/{t.nr.length}
                        </td>
                      ))}
                    </tr>
                    {t.nr.map((i) => (
                      <tr key={i} className="border-t border-zinc-100 dark:border-zinc-800">
                        <td className="py-1.5 pr-3 text-zinc-600 dark:text-zinc-300">
                          {klausur.original ? `${klausur.aufgaben[i].id}. ` : ""}
                          {klausur.aufgaben[i].t.replace(/^[^·]+ · /, "")}
                        </td>
                        {spalten.map((s) => (
                          <td key={`${s.userId}-${s.art}`} className={`px-2 py-1.5 text-center font-medium ${s.je[i] > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}>
                            {s.je[i] > 0 ? "richtig" : "falsch"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
