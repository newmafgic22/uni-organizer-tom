"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { klausurEintragSpeichern } from "@/app/lernen/klausur-auswerten/actions";
import {
  GVWL_KLAUSUR_2026,
  KLAUSUR_2026_BESTEHEN,
  KLAUSUR_2026_ID,
  TEIL_NAME,
  auswerten,
  istEingetragen,
  passtSuche,
  teilVon,
  type EchteAufgabe,
  type EigeneAntwort,
  type Eintrag,
  type Selbst,
} from "@/lib/gvwlKlausur2026";
import { zahlText } from "@/lib/gvwlProbeklausuren";

type Filter = "alle" | "mikro" | "makro" | "offen";
type ErgebnisFilter = "alle" | "falsch" | "richtig" | "leer";

/** „FALSCH“ in der Frage hervorheben, damit man es beim schnellen Lesen nicht übersieht */
function FrageText({ text }: { text: string }) {
  const teile = text.split(/(FALSCH)/);
  return (
    <>
      {teile.map((t, i) =>
        t === "FALSCH" ? (
          <b key={i} className="text-rose-600 dark:text-rose-400">
            FALSCH
          </b>
        ) : (
          <span key={i}>{t}</span>
        ),
      )}
    </>
  );
}

function Haken({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-4 w-4 ${className}`} aria-hidden>
      <path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function Kreuz({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-4 w-4 ${className}`} aria-hidden>
      <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

const antwortText = (a: EchteAufgabe, x: EigeneAntwort | undefined) => {
  if (!istEingetragen(x) || x === "leer") return "nichts eingetragen / leer gelassen";
  if (a.o && typeof x === "number") return a.o[x];
  return String(x);
};
const loesungText = (a: EchteAufgabe) => (a.o && typeof a.r === "number" ? a.o[a.r] : a.z !== undefined ? zahlText(a.z) : "");

export function KlausurAuswerten({ start, kursId }: { start: Eintrag; kursId: string | null }) {
  const [antworten, setAntworten] = useState<Record<string, EigeneAntwort>>(start.a);
  const [ausgewertet, setAusgewertet] = useState(!!start.ausgewertet);
  // Rechenaufgaben: nach dem Auswerten selbst „gewusst / nicht gewusst“ (z. B. wenn man die eigene Zahl nicht mehr weiß)
  const [selbst, setSelbst] = useState<Record<string, Selbst>>(start.s ?? {});
  const [suche, setSuche] = useState("");
  const [filter, setFilter] = useState<Filter>("alle");
  const [ergFilter, setErgFilter] = useState<ErgebnisFilter>("alle");
  const [status, setStatus] = useState<"" | "speichert" | "gespeichert" | "fehler">("");
  const erster = useRef(true);

  // automatisch speichern (kurz nach der letzten Änderung)
  useEffect(() => {
    if (erster.current) {
      erster.current = false;
      return;
    }
    setStatus("speichert");
    const id = setTimeout(() => {
      klausurEintragSpeichern({ a: antworten, s: selbst, ausgewertet })
        .then((r) => setStatus(r.ok ? "gespeichert" : "fehler"))
        .catch(() => setStatus("fehler"));
    }, 600);
    return () => clearTimeout(id);
  }, [antworten, selbst, ausgewertet]);

  const setze = (id: string, x: EigeneAntwort | undefined) =>
    setAntworten((alt) => {
      const neu = { ...alt };
      if (x === undefined || x === "") delete neu[id];
      else neu[id] = x;
      return neu;
    });

  const erg = useMemo(() => auswerten(antworten, undefined, selbst), [antworten, selbst]);
  const selbstSetzen = (id: string, x: Selbst | undefined) =>
    setSelbst((alt) => {
      const neu = { ...alt };
      if (x) neu[id] = x;
      else delete neu[id];
      return neu;
    });
  const nachId = useMemo(() => new Map(erg.aufgaben.map((x) => [x.id, x])), [erg]);
  const max = erg.max;
  const fehlend = GVWL_KLAUSUR_2026.length - erg.eingetragen;
  const anzahlSelbst = erg.aufgaben.filter((x) => x.selbst).length;

  const sichtbar = GVWL_KLAUSUR_2026.filter((a) => {
    if (!passtSuche(a, suche)) return false;
    if (ausgewertet) return ergFilter === "alle" || nachId.get(a.id)?.status === ergFilter;
    if (filter === "mikro") return a.t.startsWith("Mikro");
    if (filter === "makro") return a.t.startsWith("Makro");
    if (filter === "offen") return !istEingetragen(antworten[a.id]);
    return true;
  });

  const nachOben = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const auswertenKlick = () => {
    setAusgewertet(true);
    setErgFilter("alle");
    setSuche("");
    nachOben();
  };
  const chip = (aktiv: boolean) => `chip !px-3 !py-1.5 !text-sm ${aktiv ? "!bg-accent-600 !text-white" : ""}`;

  const suchFeld = (
    <div className="relative">
      <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden>
        <circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M13.2 13.2L17 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={suche}
        onChange={(e) => setSuche(e.target.value)}
        placeholder="Stichwort, z. B. Anleihe"
        aria-label="Fragen durchsuchen"
        className="eingabe !pl-9 text-base sm:text-sm"
        enterKeyHint="search"
      />
    </div>
  );

  if (ausgewertet) {
    const teilKarten: ReactNode = (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {erg.teile.map((t) => (
          <div key={t.teil} className="rounded-xl bg-zinc-50 px-3 py-2.5 dark:bg-zinc-800/60">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium">{TEIL_NAME[t.teil]}</span>
              <span className="tabular-nums text-zinc-600 dark:text-zinc-300">
                <b className="text-zinc-900 dark:text-zinc-100">{t.punkte}</b> / {t.max}
              </span>
            </div>
            <span className="balken mt-2 h-1.5">
              <span className="absolute inset-y-0 left-0 rounded-full bg-accent-500" style={{ width: `${t.max ? (t.punkte / t.max) * 100 : 0}%` }} />
            </span>
          </div>
        ))}
      </div>
    );
    return (
      <div className="flex flex-col gap-4">
        <section className="karte flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="abschnitt">Ergebnis (ungefähr)</p>
              <p className="mt-1 text-4xl font-semibold tabular-nums tracking-tight">
                {erg.punkte} <span className="text-xl font-medium text-zinc-500">von {max} Punkten</span>
              </p>
            </div>
            <p className="text-2xl font-semibold tabular-nums text-accent-600 dark:text-accent-400">{zahlText(erg.prozent)} %</p>
          </div>
          <div>
            <span className="balken h-3">
              <span
                className={`absolute inset-y-0 left-0 rounded-full ${erg.bestanden ? "bg-emerald-500" : "bg-amber-500"}`}
                style={{ width: `${Math.min(100, erg.prozent)}%` }}
              />
              <span className="absolute inset-y-0 w-0.5 bg-zinc-500/70" style={{ left: `${KLAUSUR_2026_BESTEHEN}%` }} aria-hidden />
            </span>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
              {erg.bestanden ? (
                <>
                  <b className="text-emerald-700 dark:text-emerald-400">Sieht nach bestanden aus.</b>{" "}
                </>
              ) : (
                <>
                  <b className="text-amber-700 dark:text-amber-400">{erg.prozent >= KLAUSUR_2026_BESTEHEN - 10 ? "Knapp unter der Grenze." : "Unter der Bestehensgrenze."}</b>{" "}
                </>
              )}
              Sicher bestanden ab {KLAUSUR_2026_BESTEHEN} %, also {max * (KLAUSUR_2026_BESTEHEN / 100)} Punkten (laut Altklausur 2024). Jede Aufgabe zählt 1 Punkt,
              falsche Kreuze geben keine Minuspunkte. Einen Notenschlüssel für GVWL kennen wir nicht, deshalb steht hier keine Note.
              {fehlend > 0 ? ` ${fehlend} Aufgaben ohne Eintrag zählen als 0 Punkte.` : ""}
              {" "}Bei jeder Aufgabe kannst du unten nach dem Blick auf die Lösung selbst „Gewusst“ oder „Nicht gewusst“ wählen
              {anzahlSelbst > 0 ? ` (${anzahlSelbst} selbst bewertet)` : ""}.
            </p>
          </div>
          {teilKarten}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="knopf-2" onClick={() => (setAusgewertet(false), nachOben())}>
              Antworten ändern
            </button>
            <a href={`/lernen/kalibrierung?klausur=${KLAUSUR_2026_ID}`} className="knopf-2">
              Vorbereitung vs. Klausur
            </a>
            {kursId && (
              <a href={`/lernen/altklausuren?kurs=${kursId}&termin=echt-2026`} className="knopf-2">
                Klausur nochmal üben
              </a>
            )}
          </div>
        </section>

        <div className="flex flex-col gap-2">
          {suchFeld}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["alle", `Alle (${erg.aufgaben.length})`],
                ["falsch", `Falsch (${erg.aufgaben.filter((x) => x.status === "falsch").length})`],
                ["richtig", `Richtig (${erg.aufgaben.filter((x) => x.status === "richtig").length})`],
                ["leer", `Leer (${erg.aufgaben.filter((x) => x.status === "leer").length})`],
              ] as [ErgebnisFilter, string][]
            ).map(([f, text]) => (
              <button key={f} type="button" className={chip(ergFilter === f)} onClick={() => setErgFilter(f)}>
                {text}
              </button>
            ))}
          </div>
        </div>

        <ol className="flex flex-col gap-3">
          {sichtbar.map((a) => {
            const x = nachId.get(a.id)!;
            const farbe =
              x.status === "richtig"
                ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300"
                : x.status === "falsch"
                  ? "bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-300"
                  : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300";
            return (
              <li key={a.id} className="karte flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-500">{a.t}</span>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${farbe}`}>
                    {x.status === "richtig" ? <Haken /> : x.status === "falsch" ? <Kreuz /> : null}
                    {x.status === "richtig" ? "Richtig, 1 Punkt" : x.status === "falsch" ? "Falsch, 0 Punkte" : "Leer, 0 Punkte"}
                  </span>
                </div>
                <p className="text-[15px] leading-relaxed">
                  <FrageText text={a.f} />
                </p>
                <dl className="flex flex-col gap-1.5 text-sm">
                  <div className="rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-800/60">
                    <dt className="text-xs font-medium text-zinc-500">Deine Antwort</dt>
                    <dd className={x.status === "falsch" ? "text-rose-700 dark:text-rose-300" : ""}>{antwortText(a, antworten[a.id])}</dd>
                  </div>
                  <div className="rounded-lg bg-emerald-50 px-3 py-2 dark:bg-emerald-500/10">
                    <dt className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {a.z !== undefined ? "Richtiges Ergebnis" : "Richtige Antwort"}
                    </dt>
                    <dd className="text-emerald-900 dark:text-emerald-200">{loesungText(a)}</dd>
                  </div>
                </dl>
                <div className="flex flex-col gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 dark:border-zinc-700">
                    <p className="text-xs text-zinc-500">
                      {x.selbst
                        ? "Selbst bewertet, zählt so in die Punkte."
                        : a.z !== undefined
                          ? "Weißt du noch, was du gerechnet hast? Dann bewerte selbst."
                          : "Weißt du noch, was du angekreuzt hast? Dann bewerte selbst."}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        aria-pressed={selbst[a.id] === "richtig"}
                        className={chip(selbst[a.id] === "richtig")}
                        onClick={() => selbstSetzen(a.id, selbst[a.id] === "richtig" ? undefined : "richtig")}
                      >
                        Gewusst
                      </button>
                      <button
                        type="button"
                        aria-pressed={selbst[a.id] === "falsch"}
                        className={chip(selbst[a.id] === "falsch")}
                        onClick={() => selbstSetzen(a.id, selbst[a.id] === "falsch" ? undefined : "falsch")}
                      >
                        Nicht gewusst
                      </button>
                      {x.selbst && (
                        <button type="button" className="px-2 text-xs text-zinc-500 underline" onClick={() => selbstSetzen(a.id, undefined)}>
                          {istEingetragen(antworten[a.id]) && antworten[a.id] !== "leer" ? (a.z !== undefined ? "Nach meiner Zahl bewerten" : "Nach meinem Kreuz bewerten") : "Zurücksetzen"}
                        </button>
                      )}
                    </div>
                  </div>
                <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                  <span className="font-medium text-zinc-800 dark:text-zinc-100">Warum: </span>
                  {a.e}
                </p>
              </li>
            );
          })}
          {!sichtbar.length && <li className="karte text-sm text-zinc-500">Keine Aufgabe passt zu diesem Filter.</li>}
        </ol>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="sticky top-2 z-10 flex flex-col gap-2 rounded-2xl border border-zinc-200 bg-white/90 p-2 shadow-sm backdrop-blur-xl sm:top-16 lg:top-3 dark:border-zinc-800 dark:bg-zinc-900/90">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">{suchFeld}</div>
          <button type="button" className="knopf !py-2" onClick={auswertenKlick}>
            Auswerten
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["alle", "Alle"],
              ["mikro", "Mikro"],
              ["makro", "Makro"],
              ["offen", `Noch offen (${fehlend})`],
            ] as [Filter, string][]
          ).map(([f, text]) => (
            <button key={f} type="button" className={chip(filter === f)} onClick={() => setFilter(f)}>
              {text}
            </button>
          ))}
          <span className="ml-auto text-xs tabular-nums text-zinc-500" aria-live="polite">
            {erg.eingetragen} / {GVWL_KLAUSUR_2026.length} eingetragen
            {status === "speichert" ? " · speichert …" : status === "gespeichert" ? " · gespeichert" : status === "fehler" ? " · nicht gespeichert" : ""}
          </span>
        </div>
      </div>

      <ol className="flex flex-col gap-3">
        {sichtbar.map((a) => {
          const x = antworten[a.id];
          const leer = x === "leer";
          return (
            <li key={a.id} className="karte flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-500">{a.t}</span>
                <span className="chip">{teilVon(a.id).endsWith("rechnen") ? "Rechnen" : "Multiple Choice"}</span>
              </div>
              <p className="text-[15px] leading-relaxed">
                <FrageText text={a.f} />
              </p>
              {a.o ? (
                <div className="flex flex-col gap-2" role="radiogroup" aria-label="Deine Antwort">
                  {a.o.map((text, j) => {
                    const an = x === j;
                    return (
                      <button
                        key={j}
                        type="button"
                        role="radio"
                        aria-checked={an}
                        onClick={() => setze(a.id, an ? undefined : j)}
                        className={`flex min-h-11 w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left text-sm leading-snug transition active:scale-[0.99] ${
                          an
                            ? "border-accent-500 bg-accent-50 text-accent-950 dark:border-accent-400 dark:bg-accent-500/15 dark:text-accent-50"
                            : "border-zinc-200 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${an ? "border-accent-600 dark:border-accent-400" : "border-zinc-300 dark:border-zinc-600"}`}
                          aria-hidden
                        >
                          {an && <span className="h-2 w-2 rounded-full bg-accent-600 dark:bg-accent-400" />}
                        </span>
                        <span>{text}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-xs font-medium text-zinc-500">Dein Ergebnis</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={typeof x === "string" && !leer ? x : ""}
                    onChange={(e) => setze(a.id, e.target.value)}
                    placeholder="Zahl, z. B. 12,5"
                    className="eingabe max-w-xs text-base tabular-nums sm:text-sm"
                  />
                </label>
              )}
              <button
                type="button"
                onClick={() => setze(a.id, leer ? undefined : "leer")}
                aria-pressed={leer}
                className={`self-start rounded-lg px-2.5 py-1.5 text-sm transition ${
                  leer ? "bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-900" : "text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                Weiß ich nicht mehr / leer gelassen
              </button>
            </li>
          );
        })}
        {!sichtbar.length && (
          <li className="karte text-sm text-zinc-500">
            {filter === "offen" && !suche ? "Alles eingetragen. Tipp unten auf „Auswerten“." : "Keine Frage passt zu diesem Stichwort."}
          </li>
        )}
      </ol>

      <div className="karte flex flex-wrap items-center gap-3">
        <p className="flex-1 text-sm text-zinc-500">
          {fehlend ? `${fehlend} Aufgaben noch ohne Eintrag. Sie zählen sonst als 0 Punkte.` : "Alle 30 Aufgaben eingetragen."}
        </p>
        <button type="button" className="knopf !px-5 !py-2.5" onClick={auswertenKlick}>
          Auswerten
        </button>
      </div>
    </div>
  );
}
