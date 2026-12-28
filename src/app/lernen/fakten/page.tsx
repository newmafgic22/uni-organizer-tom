import Link from "next/link";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { ladeFaecher } from "@/lib/gliederung";
import { kurz, kursFarbe } from "@/lib/farben";
import { GESAMT_ECTS, PO_REGELN, steckbriefFuer, type Steckbrief } from "@/lib/steckbrief";
import { fmtDatum, fmtZeit } from "@/lib/zeit";
import { naechstePruefung } from "@/lib/zweittermine";
import { istMitglied } from "@/lib/allowed";

export const dynamic = "force-dynamic";

type Termin = { titel: string; beginn: string | null; ende: string | null };

/** Alle Kurse auf einen Blick: ECTS, Klausur, Dauer, Punkte, dazu die Regeln der Prüfungsordnung. */
export default async function Fakten() {
  const { supabase, user } = await requireUser();
  const [faecher, { data: termine }, { data: noten }] = await Promise.all([
    ladeFaecher(supabase).catch(() => []),
    supabase.from("pruefungstermine").select("titel, beginn, ende").eq("angemeldet", true),
    supabase.from("pruefungen").select("titel, note, ects").eq("user_id", user?.id ?? "").not("note", "is", null),
  ]);

  const zeilen = faecher
    .map((f) => ({ f, s: steckbriefFuer(f.name) }))
    .filter((x): x is { f: (typeof faecher)[number]; s: Steckbrief } => !!x.s)
    .map((x) => ({ ...x, t: naechstePruefung(x.f.name, x.s.portal2, (termine ?? []) as Termin[], istMitglied(user)) }))
    .sort((a, b) => (a.t?.beginn ?? "9999").localeCompare(b.t?.beginn ?? "9999"));

  const bestanden = ((noten ?? []) as { titel: string; note: number | null; ects: number | null }[]).filter(
    (n) => n.ects && n.note !== null && Number(n.note) <= 4 && !/Durchschnitt/i.test(n.titel),
  );
  const ectsDa = bestanden.reduce((a, n) => a + Number(n.ects), 0);
  const ectsKlausuren = zeilen.filter((z) => z.t?.beginn).reduce((a, z) => a + z.s.ects, 0);

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <h1 className="seitentitel">Kurs-Fakten</h1>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { zahl: String(zeilen.filter((z) => z.t?.beginn).length), text: "Klausuren angemeldet" },
            { zahl: String(ectsKlausuren), text: "ECTS in diesen Klausuren" },
            { zahl: String(ectsDa), text: "ECTS schon bestanden" },
            { zahl: `${ectsDa + ectsKlausuren}/44`, text: "ECTS für die Orientierungsprüfung, wenn alles klappt" },
          ].map((k) => (
            <div key={k.text} className="karte !p-3 text-center">
              <div className="text-2xl font-semibold tabular-nums">{k.zahl}</div>
              <div className="text-xs text-zinc-500">{k.text}</div>
            </div>
          ))}
        </div>

        <section className="karte flex flex-col gap-1">
          <h2 className="abschnitt pb-1">Klausuren dieses Semester</h2>
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {zeilen.map(({ f, s, t }) => {
              const start = t?.beginn ? new Date(t.beginn) : null;
              return (
                <li key={f.id}>
                  <Link href={`/lernen/fach/${f.id}`} className="flex flex-col gap-1 py-3 hover:text-accent-600 sm:flex-row sm:items-center sm:gap-4 dark:hover:text-accent-400">
                    <span className="flex min-w-0 items-center gap-2 sm:w-64">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: kursFarbe(f.name) }} aria-hidden />
                      <span className="truncate font-medium">{kurz(f.name)}</span>
                    </span>
                    <span className="text-sm text-zinc-500 sm:w-48">{start ? (t?.hinweis ? `${fmtDatum(start)} (${t.hinweis})` : `${fmtDatum(start)}, ${fmtZeit(start)}`) : bestanden.some((n) => s.portal2.test(n.titel)) ? "schon bestanden ✓" : "Termin unbekannt"}</span>
                    <span className="text-sm text-zinc-500">
                      {s.ects} ECTS · {s.klausurMinuten} Min. · {s.punkte ?? "Punkte unbekannt"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="pt-2 text-xs text-zinc-400 dark:text-zinc-500">Tipp auf einen Kurs für den ganzen Steckbrief.</p>
        </section>

        <section className="karte flex flex-col gap-1">
          <h2 className="abschnitt pb-1">Regeln für alle Prüfungen</h2>
          <dl className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {PO_REGELN.map((r) => (
              <div key={r.label} className="grid gap-0.5 py-2 sm:grid-cols-[11rem_1fr] sm:gap-3">
                <dt className="text-sm font-medium text-zinc-500">{r.label}</dt>
                <dd className="text-sm leading-relaxed">
                  {r.wert} <span className="text-xs text-zinc-400 dark:text-zinc-500">({r.quelle})</span>
                </dd>
              </div>
            ))}
            <div className="grid gap-0.5 py-2 sm:grid-cols-[11rem_1fr] sm:gap-3">
              <dt className="text-sm font-medium text-zinc-500">Studium gesamt</dt>
              <dd className="text-sm leading-relaxed">
                {GESAMT_ECTS} ECTS, davon 12 für die Bachelorarbeit. Zur Bachelorarbeit braucht man mindestens 90 ECTS <span className="text-xs text-zinc-400 dark:text-zinc-500">(PO § 3, § 20)</span>
              </dd>
            </div>
          </dl>
          <p className="pt-2 text-xs text-zinc-400 dark:text-zinc-500">
            Quelle: Prüfungsordnung B.Sc. Wirtschaftspädagogik 2023. Wie die Gesamtnote gewichtet wird, haben wir dort noch nicht nachgelesen, deshalb steht es hier nicht.
          </p>
        </section>
      </main>
    </>
  );
}
