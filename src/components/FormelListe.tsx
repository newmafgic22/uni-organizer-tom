"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { sucheFormeln } from "@/lib/formeln";

/** Eine Formel, auf dem Server schon zu HTML gerendert (Formeln mit KaTeX) */
export type FormelAnzeige = {
  gi: number;
  fi: number;
  nr: number;
  gruppe: string;
  name: string;
  /** Klartext für die Suche (Name, Zeichen, Wann, Falle, LaTeX) */
  text: string;
  formelHtml: string;
  zeichenHtml?: string;
  wannHtml?: string;
  falleHtml?: string;
  beispiel?: { aufgabeHtml: string; schritteHtml: string[]; ergebnisHtml: string };
  uebung: boolean;
  thema?: string;
  alt?: { a: number; k: number };
};

type Sortierung = "vorlesung" | "klausur";

const zahl = (x: number) => (Math.round(x * 10) / 10).toLocaleString("de-DE", { minimumFractionDigits: x > 0 && x < 1 ? 1 : 0, maximumFractionDigits: 1 });

export function FormelListe({
  formeln,
  gruppen,
  klausuren,
  fachId,
  startFrage,
  startSortierung,
}: {
  formeln: FormelAnzeige[];
  gruppen: string[];
  /** Zahl der echten Altklausuren, denen die Formeln zugeordnet wurden (null = noch nicht gezählt) */
  klausuren: number | null;
  fachId: string;
  startFrage: string;
  startSortierung: Sortierung;
}) {
  const [frage, setFrage] = useState(startFrage);
  const [sortierung, setSortierung] = useState<Sortierung>(klausuren ? startSortierung : "vorlesung");
  const feld = useRef<HTMLInputElement>(null);

  // Suche und Sortierung in der Adresse merken (Zurück-Taste landet wieder hier)
  useEffect(() => {
    const u = new URL(window.location.href);
    if (frage) u.searchParams.set("q", frage);
    else u.searchParams.delete("q");
    if (sortierung === "klausur") u.searchParams.set("sort", "klausur");
    else u.searchParams.delete("sort");
    window.history.replaceState(window.history.state, "", u);
  }, [frage, sortierung]);

  // "/" springt ins Suchfeld (PC)
  useEffect(() => {
    const t = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        feld.current?.focus();
      }
    };
    document.addEventListener("keydown", t);
    return () => document.removeEventListener("keydown", t);
  }, []);

  const schnitt = (f: FormelAnzeige) => (klausuren && f.alt ? f.alt.a / klausuren : 0);
  const treffer = useMemo(() => {
    const liste = sucheFormeln(formeln, frage);
    if (sortierung !== "klausur") return liste;
    return liste.slice().sort((a, b) => schnitt(b) - schnitt(a) || (b.alt?.k ?? 0) - (a.alt?.k ?? 0) || a.nr - b.nr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formeln, frage, sortierung, klausuren]);
  const gruppiert = !frage.trim() && sortierung === "vorlesung";

  const knopf = (aktiv: boolean) =>
    `shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
      aktiv ? "border-accent-500 bg-accent-600 text-white dark:bg-accent-500" : "border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
    }`;

  const karte = (f: FormelAnzeige, mitGruppe: boolean) => (
    <article key={`${f.gi}-${f.fi}`} className="karte flex break-inside-avoid flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          {mitGruppe && <span className="text-xs text-zinc-500">{f.gruppe}</span>}
          <h3 className="font-semibold">
            <span className="mr-1.5 text-zinc-400 tabular-nums">{f.nr}.</span>
            {f.name}
          </h3>
        </div>
        {f.thema && (
          <Link href={`/lernen/${f.thema}?tab=zusammenfassung`} className="shrink-0 text-xs text-zinc-500 hover:text-accent-600 print:hidden">
            📖 im Skript
          </Link>
        )}
      </div>
      {klausuren !== null && (
        <p className="-mt-1 text-xs">
          {f.alt && f.alt.a > 0 ? (
            <span className="rounded-full bg-accent-50 px-2 py-0.5 font-medium text-accent-700 dark:bg-accent-500/10 dark:text-accent-300" title={`${f.alt.a} Aufgaben in ${f.alt.k} von ${klausuren} Altklausuren`}>
              📊 Ø {zahl(schnitt(f))} pro Altklausur · in {f.alt.k} von {klausuren}
            </span>
          ) : (
            <span className="text-zinc-400">in keiner Altklausur gebraucht</span>
          )}
        </p>
      )}
      <div className="overflow-x-auto rounded-xl bg-accent-50/60 px-3 py-1 text-center text-lg dark:bg-accent-500/10" dangerouslySetInnerHTML={{ __html: f.formelHtml }} />
      {f.zeichenHtml && <div className="text-sm text-zinc-600 dark:text-zinc-300" dangerouslySetInnerHTML={{ __html: f.zeichenHtml }} />}
      {f.wannHtml && <p className="text-sm" dangerouslySetInnerHTML={{ __html: f.wannHtml }} />}
      {f.falleHtml && <p className="kasten kasten-warnung !m-0 text-sm" dangerouslySetInnerHTML={{ __html: f.falleHtml }} />}
      {(f.beispiel || f.uebung) && (
        <div className="flex flex-col gap-2 print:hidden">
          {f.beispiel && (
            <details className="group rounded-xl bg-zinc-50 text-sm dark:bg-zinc-800/60">
              <summary className="cursor-pointer px-3 py-2 font-medium">Rechenbeispiel</summary>
              <div className="flex flex-col gap-1.5 px-3 pb-3">
                <div dangerouslySetInnerHTML={{ __html: f.beispiel.aufgabeHtml }} />
                <ol className="flex list-decimal flex-col gap-1 pl-5 text-zinc-600 dark:text-zinc-300">
                  {f.beispiel.schritteHtml.map((s, i) => (
                    <li key={i} dangerouslySetInnerHTML={{ __html: s }} />
                  ))}
                </ol>
                <p className="font-semibold" dangerouslySetInnerHTML={{ __html: f.beispiel.ergebnisHtml }} />
              </div>
            </details>
          )}
          {f.uebung && (
            <Link href={`/lernen/rechnen?kurs=${fachId}&formel=${f.gi}-${f.fi}`} className="knopf-2 self-start !py-1.5 text-sm">
              ✍️ Übungsaufgabe rechnen
            </Link>
          )}
        </div>
      )}
    </article>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-2 z-10 flex flex-col gap-2 rounded-2xl border border-zinc-200 bg-white/90 p-2 shadow-sm backdrop-blur-xl sm:top-16 lg:top-3 dark:border-zinc-800 dark:bg-zinc-900/90 print:hidden">
        <label className="relative block">
          <span className="sr-only">Formel suchen</span>
          <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden>
            <circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M13.5 13.5 17 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <input
            ref={feld}
            type="search"
            value={frage}
            onChange={(e) => setFrage(e.target.value)}
            placeholder={`${formeln.length} Formeln durchsuchen …`}
            className="eingabe !pl-9"
            autoComplete="off"
            enterKeyHint="search"
          />
        </label>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="shrink-0 pl-1 text-xs text-zinc-500">Sortieren:</span>
          <button type="button" className={knopf(sortierung === "vorlesung")} aria-pressed={sortierung === "vorlesung"} onClick={() => setSortierung("vorlesung")}>
            Wie in der Vorlesung
          </button>
          <button
            type="button"
            className={`${knopf(sortierung === "klausur")} disabled:cursor-not-allowed disabled:opacity-50`}
            aria-pressed={sortierung === "klausur"}
            disabled={!klausuren}
            title={klausuren ? undefined : "Die Häufigkeit in Altklausuren wird gerade ermittelt"}
            onClick={() => setSortierung("klausur")}
          >
            📊 Am häufigsten in Altklausuren
          </button>
        </div>
      </div>

      <p className="text-xs text-zinc-500" aria-live="polite">
        {treffer.length === formeln.length ? `${treffer.length} Formeln` : `${treffer.length} von ${formeln.length} Formeln`}
        {klausuren ? ` · Häufigkeit aus ${klausuren} echten Altklausuren (ohne Übungsblätter)` : " · Die Häufigkeit in Altklausuren wird gerade ermittelt."}
      </p>

      {treffer.length === 0 && <p className="karte text-sm text-zinc-500">Nichts gefunden. Versuch es mit einem kürzeren Wort.</p>}

      {gruppiert ? (
        <>
          <nav className="karte flex flex-wrap gap-x-4 gap-y-1 text-sm print:hidden">
            {gruppen.map((g, i) => (
              <a key={i} href={`#gruppe-${i}`} className="text-accent-600 hover:underline dark:text-accent-400">
                {g}
              </a>
            ))}
          </nav>
          {gruppen.map((g, gi) => (
            <section key={gi} id={`gruppe-${gi}`} className="flex scroll-mt-20 flex-col gap-3">
              <h2 className="abschnitt pt-2">{g}</h2>
              {treffer.filter((f) => f.gi === gi).map((f) => karte(f, false))}
            </section>
          ))}
        </>
      ) : (
        <div className="flex flex-col gap-3">{treffer.map((f) => karte(f, true))}</div>
      )}
    </div>
  );
}
