import type { Fakt, Steckbrief as SB } from "@/lib/steckbrief";
import { PO_REGELN, GESAMT_ECTS, prozentVonGesamt } from "@/lib/steckbrief";
import { fmtDatum, fmtZeit, tagKey } from "@/lib/zeit";

export type PruefungInfo = { beginn: string | null; ende: string | null; raum: string | null; form: string | null; versuch?: number | null; hinweis?: string };

function Zeile({ f }: { f: Fakt }) {
  const unbekannt = f.wert === "unbekannt" || f.wert.startsWith("unbekannt ");
  return (
    <div className="grid gap-0.5 py-2 sm:grid-cols-[11rem_1fr] sm:gap-3">
      <dt className="text-sm font-medium text-zinc-500">{f.label}</dt>
      <dd className={`text-sm leading-relaxed ${unbekannt ? "italic text-zinc-400 dark:text-zinc-500" : ""}`}>
        {f.wert}
        {f.quelle && <span className="ml-1.5 text-xs text-zinc-400 dark:text-zinc-500">({f.quelle})</span>}
      </dd>
    </div>
  );
}

function Liste({ titel, fakten }: { titel: string; fakten: Fakt[] }) {
  if (!fakten.length) return null;
  return (
    <section>
      <h3 className="abschnitt pb-1 pt-3">{titel}</h3>
      <dl className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {fakten.map((f) => (
          <Zeile key={f.label} f={f} />
        ))}
      </dl>
    </section>
  );
}

function tageBis(beginn: Date, jetzt = new Date()) {
  const a = new Date(`${tagKey(jetzt)}T12:00:00Z`).getTime();
  const b = new Date(`${tagKey(beginn)}T12:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

export function Steckbrief({ s, pruefung, themen, prozent }: { s: SB; pruefung: PruefungInfo | null; themen: number; prozent: number }) {
  const start = pruefung?.beginn ? new Date(pruefung.beginn) : null;
  const ende = pruefung?.ende ? new Date(pruefung.ende) : null;
  const tage = start ? tageBis(start) : null;

  const klausur: Fakt[] = [
    start
      ? {
          label: "Termin",
          wert: `${pruefung?.hinweis ? `${fmtDatum(start)} (${pruefung.hinweis})` : `${fmtDatum(start)}, ${fmtZeit(start)}${ende ? `–${fmtZeit(ende)}` : ""} Uhr`}${tage !== null && tage >= 0 ? (tage === 0 ? " · heute!" : ` · in ${tage} ${tage === 1 ? "Tag" : "Tagen"}`) : ""}`,
          quelle: pruefung?.hinweis ? "Prüfungszeitraum der Uni bzw. QM Orga Slides, bitte in Portal2 prüfen" : "Portal2",
        }
      : { label: "Termin", wert: "unbekannt" },
    ...(pruefung?.raum ? [{ label: "Raum", wert: pruefung.raum, quelle: "Portal2" }] : []),
    { label: "Dauer", wert: `${s.klausurMinuten} Minuten`, quelle: "Modulkatalog" },
    ...(pruefung?.form ? [{ label: "Prüfungsform", wert: pruefung.form, quelle: "Portal2" }] : []),
    ...(pruefung?.versuch ? [{ label: "Dein Versuch", wert: `${pruefung.versuch}. Versuch`, quelle: "Portal2" }] : []),
    ...s.klausur,
    { label: "Prüfer", wert: s.pruefer, quelle: "Modulkatalog" },
  ];

  const kurs: Fakt[] = [
    ...s.kurs,
    { label: "Präsenz pro Woche", wert: s.sws, quelle: "Modulkatalog" },
    { label: "Themen in der App", wert: `${themen} Themen, ${prozent} % der Fragen sitzen` },
  ];

  const kacheln = [
    { zahl: String(s.ects), text: "ECTS" },
    { zahl: `${s.aufwandStd} h`, text: "Arbeitsaufwand" },
    { zahl: `${s.klausurMinuten}′`, text: "Klausur" },
    { zahl: tage !== null && tage >= 0 ? String(tage) : "–", text: tage === 1 ? "Tag bis Klausur" : "Tage bis Klausur" },
  ];

  return (
    <details className="karte group" open>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
        <h2 className="font-semibold">
          Steckbrief{s.code ? <span className="ml-2 text-sm font-normal text-zinc-500">{s.code}</span> : null}
        </h2>
        <span className="text-xs text-zinc-400 transition group-open:rotate-180" aria-hidden>
          ▾
        </span>
      </summary>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {kacheln.map((k) => (
          <div key={k.text} className="rounded-xl bg-zinc-50 px-3 py-2.5 text-center dark:bg-zinc-800/60">
            <div className="text-xl font-semibold tabular-nums">{k.zahl}</div>
            <div className="text-xs text-zinc-500">{k.text}</div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-zinc-500">
        {s.ects} von {GESAMT_ECTS} ECTS im Studium, das sind {prozentVonGesamt(s.ects)} %. Der Modulkatalog rechnet mit 30 Stunden Arbeit pro ECTS.
      </p>
      <Liste titel="Klausur" fakten={klausur} />
      <Liste titel="Veranstaltung" fakten={kurs} />
      <Liste titel="Regeln für alle Prüfungen" fakten={PO_REGELN} />
      <p className="mt-3 text-xs text-zinc-400 dark:text-zinc-500">
        Nur belegte Fakten aus Modulkatalog, Prüfungsordnung (2023), Portal2 und den ILIAS-Folien. „unbekannt“ heißt: dazu steht nirgends etwas Verlässliches. Durchfallquoten oder Notenschnitte haben wir in keiner Quelle gefunden.
      </p>
    </details>
  );
}
