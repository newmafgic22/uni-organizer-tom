"use client";
import { Chips, Schalter, Segment } from "@/components/Auswahl";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { klausurEintragSpeichern } from "@/app/lernen/klausur-auswerten/actions";
import {
  KLAUSUR_2026_ID,
  istEingetragen,
  passtSuche,
  type EchteAufgabe,
  type EigeneAntwort,
  type Eintrag,
  type Selbst,
} from "@/lib/gvwlKlausur2026";
import { auswertKlausur, werteAus } from "@/lib/klausurAuswertung";
import { zahlText } from "@/lib/gvwlProbeklausuren";

type Filter = "alle" | "mikro" | "makro" | "offen";
/** Fragen mit Formeln, auf dem Server fertig gesetzt (je Aufgabe: Frage, Antworten, Erklärung) */
export type AufgabenHtml = Record<string, { f: string; o: string[]; e: string }>;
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

export function KlausurAuswerten({ klausurId, start, html, uebenHref, partner }: { klausurId: string; start: Eintrag; html?: AufgabenHtml; uebenHref: string | null; partner: string | null }) {
  const klausur = auswertKlausur(klausurId);
  const gvwl = klausur.id === KLAUSUR_2026_ID;
  const frage = (a: EchteAufgabe) => (html?.[a.id] ? <span dangerouslySetInnerHTML={{ __html: html[a.id].f }} /> : <FrageText text={a.f} />);
  const option = (a: EchteAufgabe, j: number) => (html?.[a.id] ? <span dangerouslySetInnerHTML={{ __html: html[a.id].o[j] }} /> : a.o![j]);
  // bei der Originalreihenfolge Nummer und Buchstaben zeigen, damit man vom Klausurbogen abschreiben kann
  const kopf = (a: EchteAufgabe) => (klausur.original ? `Aufgabe ${a.id} · ${a.t}` : a.t);
  const buchstabe = (j: number) => (klausur.original ? <b className="mr-1.5">{"ABCD"[j]}</b> : null);
  const antwortText = (a: EchteAufgabe, x: EigeneAntwort | undefined) => {
    if (!istEingetragen(x) || x === "leer") return "nichts eingetragen / leer gelassen";
    if (a.o && typeof x === "number") return <>{buchstabe(x)}{option(a, x)}</>;
    return String(x);
  };
  const loesungText = (a: EchteAufgabe) => (a.o && typeof a.r === "number" ? <>{buchstabe(a.r)}{option(a, a.r)}</> : a.z !== undefined ? zahlText(a.z) : "");
  const [antworten, setAntworten] = useState<Record<string, EigeneAntwort>>(start.a);
  const [ausgewertet, setAusgewertet] = useState(!!start.ausgewertet);
  const [geteilt, setGeteilt] = useState(!!start.geteilt);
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
      klausurEintragSpeichern(klausurId, { a: antworten, s: selbst, ausgewertet, geteilt })
        .then((r) => setStatus(r.ok ? "gespeichert" : "fehler"))
        .catch(() => setStatus("fehler"));
    }, 600);
    return () => clearTimeout(id);
  }, [klausurId, antworten, selbst, ausgewertet, geteilt]);

  const setze = (id: string, x: EigeneAntwort | undefined) =>
    setAntworten((alt) => {
      const neu = { ...alt };
      if (x === undefined || x === "") delete neu[id];
      else neu[id] = x;
      return neu;
    });

  const erg = useMemo(() => werteAus(klausur, antworten, selbst), [klausur, antworten, selbst]);
  const selbstSetzen = (id: string, x: Selbst | undefined) =>
    setSelbst((alt) => {
      const neu = { ...alt };
      if (x) neu[id] = x;
      else delete neu[id];
      return neu;
    });
  const nachId = useMemo(() => new Map(erg.aufgaben.map((x) => [x.id, x])), [erg]);
  const max = erg.max;
  const fehlend = klausur.aufgaben.length - erg.eingetragen;
  const anzahlSelbst = erg.aufgaben.filter((x) => x.selbst).length;

  const sichtbar = klausur.aufgaben.filter((a) => {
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
              <span className="font-medium">{klausur.teile.find((x) => x.id === t.teil)?.name}</span>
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
              <span className="absolute inset-y-0 w-0.5 bg-zinc-500/70" style={{ left: `${(klausur.bestehenPunkte / max) * 100}%` }} aria-hidden />
            </span>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
              {erg.bestanden ? (
                <>
                  <b className="text-emerald-700 dark:text-emerald-400">Sieht nach bestanden aus.</b>{" "}
                </>
              ) : (
                <>
                  <b className="text-amber-700 dark:text-amber-400">{erg.punkte >= klausur.bestehenPunkte - 3 ? "Knapp unter der Grenze." : "Unter der Bestehensgrenze."}</b>{" "}
                </>
              )}
              {gvwl ? "Sicher bestanden ab 50 %, also 15 Punkten (laut Altklausur 2024)." : `Sicher bestanden ab ${klausur.bestehenPunkte} Punkten (laut Deckblatt).`} Jede Aufgabe zählt 1 Punkt,
              falsche Kreuze geben keine Minuspunkte. Einen Notenschlüssel für {klausur.fach} kennen wir nicht, deshalb steht hier keine Note.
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
            <a href={`/lernen/kalibrierung?klausur=${klausur.id}`} className="knopf-2">
              Vorbereitung vs. Klausur
            </a>
            {uebenHref && (
              <a href={uebenHref} className="knopf-2">
                Klausur nochmal üben
              </a>
            )}
            {partner && (
              <a href={`/lernen/klausur-vergleich?klausur=${klausur.id}`} className="knopf-2">
                Vergleich mit {partner}
              </a>
            )}
          </div>
          {partner && (
            <div>
              <Schalter an={geteilt} onChange={setGeteilt} text={`${partner} darf mein Ergebnis im Vergleich sehen`} />
              <p className="px-1.5 text-xs text-zinc-500">
                Sichtbar sind deine Punkte und welche Aufgaben richtig oder falsch waren, nicht was du angekreuzt hast.
                {status === "speichert" ? " Speichert …" : status === "gespeichert" ? " Gespeichert." : status === "fehler" ? " Nicht gespeichert." : ""}
              </p>
            </div>
          )}
        </section>

        <div className="flex flex-col gap-2">
          {suchFeld}
          <div>
            <Segment
              name="Aufgaben"
              wert={ergFilter}
              onChange={(w) => setErgFilter(w as ErgebnisFilter)}
              optionen={[
                { wert: "alle", text: "Alle", anzahl: erg.aufgaben.length },
                { wert: "falsch", text: "Falsch", anzahl: erg.aufgaben.filter((x) => x.status === "falsch").length },
                { wert: "richtig", text: "Richtig", anzahl: erg.aufgaben.filter((x) => x.status === "richtig").length },
                { wert: "leer", text: "Leer", anzahl: erg.aufgaben.filter((x) => x.status === "leer").length },
              ]}
            />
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
                  <span className="text-xs font-medium text-zinc-500">{kopf(a)}</span>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${farbe}`}>
                    {x.status === "richtig" ? <Haken /> : x.status === "falsch" ? <Kreuz /> : null}
                    {x.status === "richtig" ? "Richtig, 1 Punkt" : x.status === "falsch" ? "Falsch, 0 Punkte" : "Leer, 0 Punkte"}
                  </span>
                </div>
                <p className="text-[15px] leading-relaxed">
                  {frage(a)}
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
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Chips
                        name="Selbst bewerten"
                        gewaehlt={selbst[a.id] ? [selbst[a.id]!] : []}
                        onChange={(w) => selbstSetzen(a.id, selbst[a.id] === w ? undefined : (w as "richtig" | "falsch"))}
                        optionen={[
                          { wert: "richtig", text: "Gewusst" },
                          { wert: "falsch", text: "Nicht gewusst" },
                        ]}
                      />
                      {x.selbst && (
                        <button type="button" className="px-2 text-xs text-zinc-500 underline" onClick={() => selbstSetzen(a.id, undefined)}>
                          {istEingetragen(antworten[a.id]) && antworten[a.id] !== "leer" ? (a.z !== undefined ? "Nach meiner Zahl bewerten" : "Nach meinem Kreuz bewerten") : "Zurücksetzen"}
                        </button>
                      )}
                    </div>
                  </div>
                <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                  <span className="font-medium text-zinc-800 dark:text-zinc-100">Warum: </span>
                  {html?.[a.id] ? <span dangerouslySetInnerHTML={{ __html: html[a.id].e }} /> : a.e}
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
          <Segment
            name="Aufgaben"
            wert={filter}
            onChange={(w) => setFilter(w as Filter)}
            optionen={[
              { wert: "alle", text: "Alle" },
              ...(gvwl ? [{ wert: "mikro", text: "Mikro" }, { wert: "makro", text: "Makro" }] : []),
              { wert: "offen", text: "Noch offen", anzahl: fehlend },
            ]}
          />
          <span className="ml-auto text-xs tabular-nums text-zinc-500" aria-live="polite">
            {erg.eingetragen} / {klausur.aufgaben.length} eingetragen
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
                <span className="text-xs font-medium text-zinc-500">{kopf(a)}</span>
                <span className="chip">{a.z !== undefined ? "Rechnen" : "Multiple Choice"}</span>
              </div>
              <p className="text-[15px] leading-relaxed">
                {frage(a)}
              </p>
              {a.o ? (
                <div className="flex flex-col gap-2" role="radiogroup" aria-label="Deine Antwort">
                  {a.o.map((_, j) => {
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
                        <span>{buchstabe(j)}{option(a, j)}</span>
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
              <span className="self-start">
                <Schalter an={leer} onChange={(an) => setze(a.id, an ? "leer" : undefined)} text="Weiß ich nicht mehr / leer gelassen" />
              </span>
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
          {fehlend ? `${fehlend} Aufgaben noch ohne Eintrag. Sie zählen sonst als 0 Punkte.` : `Alle ${max} Aufgaben eingetragen.`}
        </p>
        <button type="button" className="knopf !px-5 !py-2.5" onClick={auswertenKlick}>
          Auswerten
        </button>
      </div>
    </div>
  );
}
