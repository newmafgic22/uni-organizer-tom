"use client";
// Gemeinsame Auswahl-Bausteine der App (Doku: src/components/AUSWAHL.md).
// Mehrfach-Dropdown, Einfach-Dropdown, Segment-Schalter, Chips, An/Aus-Schalter: gleiches Aussehen,
// Tippflächen ab 44 px, per Tastatur bedienbar (Tab, Enter/Leertaste, Esc schließt), Dark Mode, bleibt im Bildschirm.
import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

// ---------- Hilfen ----------

type Zustand = "an" | "aus" | "teilweise";

function zustandVon(werte: string[], gewaehlt: Set<string>): Zustand {
  const n = werte.filter((w) => gewaehlt.has(w)).length;
  return n === werte.length ? "an" : n === 0 ? "aus" : "teilweise";
}

/** Kästchen mit Haken (an), Strich (teilweise) oder leer */
export function Haken({ zustand, rund = false }: { zustand: Zustand; rund?: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid h-5 w-5 shrink-0 place-items-center border-2 transition-colors ${rund ? "rounded-full" : "rounded-md"} ${
        zustand === "aus" ? "border-zinc-300 bg-white dark:border-zinc-600 dark:bg-zinc-900" : "border-accent-600 bg-accent-600 text-white dark:border-accent-500 dark:bg-accent-500"
      }`}
    >
      {zustand === "an" && (
        <svg viewBox="0 0 16 16" className="h-3 w-3">
          <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {zustand === "teilweise" && <span className="h-0.5 w-2.5 rounded-full bg-white" />}
    </span>
  );
}

function Pfeil({ offen }: { offen: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 opacity-60 transition-transform ${offen ? "rotate-180" : ""}`} aria-hidden>
      <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const zahl = (n: number) => n.toLocaleString("de-DE");

// ---------- Aufklapp-Fenster (für beide Dropdowns) ----------

/**
 * Knopf + aufklappendes Fenster. Das Fenster liegt fest über der Seite (Portal), bleibt im Bildschirm
 * (öffnet nach oben, wenn unten kein Platz ist), schließt bei Esc, Klick daneben und wenn der Fokus es verlässt.
 */
function Aufklapp({
  knopf,
  aktiv,
  titel,
  breite = 320,
  children,
  beschriftung,
}: {
  knopf: ReactNode;
  /** farbig hervorgehoben (z. B. weil nicht alles gewählt ist) */
  aktiv?: boolean;
  titel: string;
  breite?: number;
  children: (schliessen: () => void) => ReactNode;
  beschriftung?: string;
}) {
  const [offen, setOffen] = useState(false);
  const knopfRef = useRef<HTMLButtonElement>(null);
  const fensterRef = useRef<HTMLDivElement>(null);
  const [lage, setLage] = useState<{ left: number; top?: number; bottom?: number; width: number; maxHeight: number } | null>(null);
  const id = useId();

  const schliessen = useCallback((fokus = true) => {
    setOffen(false);
    if (fokus) knopfRef.current?.focus();
  }, []);

  const messen = useCallback(() => {
    const k = knopfRef.current?.getBoundingClientRect();
    if (!k) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(breite, vw - 16);
    const left = Math.min(Math.max(8, k.left), vw - width - 8);
    const unten = vh - k.bottom - 14;
    const oben = k.top - 14;
    if (unten < 260 && oben > unten) setLage({ left, bottom: vh - k.top + 6, width, maxHeight: Math.min(oben, 520) });
    else setLage({ left, top: k.bottom + 6, width, maxHeight: Math.min(Math.max(unten, 160), 520) });
  }, [breite]);

  useLayoutEffect(() => {
    if (offen) messen();
  }, [offen, messen]);

  useEffect(() => {
    if (!offen) return;
    const weg = (e: PointerEvent) => {
      const z = e.target as Node;
      if (!fensterRef.current?.contains(z) && !knopfRef.current?.contains(z)) schliessen(false);
    };
    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        schliessen();
      }
    };
    document.addEventListener("pointerdown", weg);
    window.addEventListener("keydown", taste, true);
    window.addEventListener("resize", messen);
    window.addEventListener("scroll", messen, true);
    return () => {
      document.removeEventListener("pointerdown", weg);
      window.removeEventListener("keydown", taste, true);
      window.removeEventListener("resize", messen);
      window.removeEventListener("scroll", messen, true);
    };
  }, [offen, schliessen, messen]);

  // Fokus ins Fenster (erster Eintrag), damit Tastatur sofort geht
  useEffect(() => {
    if (offen && lage) (fensterRef.current?.querySelector<HTMLElement>("[data-start-fokus]") ?? fensterRef.current?.querySelector<HTMLElement>("button, a"))?.focus();
  }, [offen, lage]);

  return (
    <>
      <button
        ref={knopfRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={offen}
        aria-controls={offen ? id : undefined}
        aria-label={beschriftung}
        onClick={() => setOffen((o) => !o)}
        className={`tippflaeche inline-flex min-h-10 max-w-full items-center gap-1.5 rounded-xl border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 ${
          aktiv
            ? "border-accent-300 bg-accent-50 text-accent-900 hover:bg-accent-100 dark:border-accent-500/50 dark:bg-accent-500/15 dark:text-accent-100 dark:hover:bg-accent-500/25"
            : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
        }`}
      >
        {knopf}
        <Pfeil offen={offen} />
      </button>
      {offen &&
        lage &&
        createPortal(
          <div
            ref={fensterRef}
            id={id}
            role="dialog"
            aria-label={titel}
            style={{ position: "fixed", left: lage.left, top: lage.top, bottom: lage.bottom, width: lage.width, maxHeight: lage.maxHeight }}
            className="blatt-rein z-50 flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white text-sm shadow-xl dark:border-zinc-700 dark:bg-zinc-900"
            onBlur={(e) => {
              const z = e.relatedTarget as Node | null;
              if (z && !fensterRef.current?.contains(z) && !knopfRef.current?.contains(z)) schliessen(false);
            }}
          >
            {children(() => schliessen())}
          </div>,
          document.body,
        )}
    </>
  );
}

// ---------- Mehrfach-Dropdown ----------

export type MehrfachEintrag = {
  /** eindeutige Id der Zeile */
  id: string;
  text: ReactNode;
  /** Klartext für „nur …“ (Screenreader) und die Kurzanzeige */
  kurz?: string;
  /** Werte, die diese Zeile schaltet (Standard: [id]); mehrere = Zeile zeigt „teilweise“ */
  werte?: string[];
  /** Anzahl Fragen o. Ä. bei der übrigen Auswahl; 0 = ausgegraut */
  anzahl?: number;
};
export type MehrfachGruppe = { id: string; titel: ReactNode; kurz?: string; eintraege: MehrfachEintrag[] };

/**
 * Dropdown mit Mehrfachauswahl: Häkchen je Zeile, „Alle“ / „Keine“, je Zeile „nur“ (auch ohne Hover bedienbar).
 * Mit `gruppen` schaltet die Gruppenüberschrift alle Einträge der Gruppe.
 */
export function MehrfachDropdown({
  name,
  eintraege,
  gruppen,
  gewaehlt,
  onChange,
  zusammenfassung,
  breite,
}: {
  name: string;
  eintraege?: MehrfachEintrag[];
  gruppen?: MehrfachGruppe[];
  gewaehlt: Set<string>;
  onChange: (neu: Set<string>) => void;
  /** Kurzanzeige auf dem Knopf, z. B. „1, 2“ (Standard: Alle / Keine / Liste) */
  zusammenfassung?: string;
  breite?: number;
}) {
  const liste = gruppen ?? [{ id: "", titel: null, eintraege: eintraege ?? [] }];
  const werteVon = (e: MehrfachEintrag) => e.werte ?? [e.id];
  const alle = [...new Set(liste.flatMap((g) => g.eintraege.flatMap(werteVon)))];
  const ganz = alle.every((w) => gewaehlt.has(w));
  const anzahlGewaehlt = alle.filter((w) => gewaehlt.has(w)).length;
  const text =
    zusammenfassung ??
    (ganz
      ? "Alle"
      : anzahlGewaehlt === 0
        ? "Keine"
        : (() => {
            const an = liste.flatMap((g) => g.eintraege).filter((e) => zustandVon(werteVon(e), gewaehlt) === "an");
            const namen = an.map((e) => e.kurz ?? String(e.text));
            return namen.length && namen.length <= 2 ? namen.join(", ") : `${anzahlGewaehlt} von ${alle.length}`;
          })());

  const setze = (werte: string[], an: boolean) => {
    const neu = new Set(gewaehlt);
    for (const w of werte) {
      if (an) neu.add(w);
      else neu.delete(w);
    }
    onChange(neu);
  };

  const zeile = (id: string, inhalt: ReactNode, werte: string[], anzahl: number | undefined, kurz: string, kopf = false, eingerueckt = false) => {
    const z = zustandVon(werte, gewaehlt);
    const leer = anzahl === 0;
    return (
      <div key={id} className={`flex items-center gap-1 rounded-xl ${eingerueckt ? "pl-5" : ""} hover:bg-zinc-50 dark:hover:bg-zinc-800/70`}>
        <button
          type="button"
          role="checkbox"
          aria-checked={z === "an" ? true : z === "aus" ? false : "mixed"}
          onClick={() => setze(werte, z !== "an")}
          className={`flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl px-2 text-left focus-visible:outline-2 focus-visible:outline-accent-500 ${kopf ? "font-semibold" : ""} ${
            leer ? "text-zinc-400 dark:text-zinc-500" : ""
          }`}
        >
          <Haken zustand={z} />
          <span className="min-w-0 flex-1 leading-snug">{inhalt}</span>
          {z === "teilweise" && <span className="shrink-0 text-xs font-medium text-accent-700 dark:text-accent-300">teilweise</span>}
          {anzahl !== undefined && <span className={`shrink-0 text-xs tabular-nums ${leer ? "" : "text-zinc-500"}`}>{zahl(anzahl)}</span>}
        </button>
        <button
          type="button"
          onClick={() => onChange(new Set(werte))}
          aria-label={`Nur ${kurz}`}
          className="min-h-11 shrink-0 rounded-lg px-2.5 text-xs font-medium text-accent-700 hover:bg-accent-50 focus-visible:outline-2 focus-visible:outline-accent-500 dark:text-accent-300 dark:hover:bg-accent-500/15"
        >
          nur
        </button>
      </div>
    );
  };

  return (
    <Aufklapp
      aktiv={!ganz}
      titel={name}
      breite={breite ?? (gruppen ? 380 : 300)}
      beschriftung={`${name}: ${text}`}
      knopf={
        <>
          <span className={ganz ? "text-zinc-500 dark:text-zinc-400" : "font-medium"}>{name}</span>
          {!ganz && <span className="min-w-0 truncate font-semibold sm:max-w-56">{text}</span>}
        </>
      }
    >
      {(schliessen) => (
        <>
          <div className="flex items-center gap-1 border-b border-zinc-100 px-2 py-1 dark:border-zinc-800">
            <span className="flex-1 px-2 font-semibold">{name}</span>
            <button type="button" data-start-fokus onClick={() => onChange(new Set(alle))} disabled={ganz} className="min-h-11 rounded-lg px-3 text-sm font-medium text-accent-700 hover:bg-accent-50 disabled:text-zinc-400 disabled:hover:bg-transparent dark:text-accent-300 dark:hover:bg-accent-500/15 dark:disabled:text-zinc-600">
              Alle
            </button>
            <button type="button" onClick={() => onChange(new Set())} disabled={anzahlGewaehlt === 0} className="min-h-11 rounded-lg px-3 text-sm font-medium text-accent-700 hover:bg-accent-50 disabled:text-zinc-400 disabled:hover:bg-transparent dark:text-accent-300 dark:hover:bg-accent-500/15 dark:disabled:text-zinc-600">
              Keine
            </button>
            <button type="button" onClick={schliessen} aria-label="Schließen" className="grid min-h-11 min-w-11 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800">
              <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain p-1.5">
            {liste.map((g) => (
              <div key={g.id} className={gruppen ? "border-b border-zinc-100 py-1 last:border-0 dark:border-zinc-800" : ""}>
                {gruppen &&
                  zeile(
                    `g-${g.id}`,
                    g.titel,
                    [...new Set(g.eintraege.flatMap(werteVon))],
                    g.eintraege.some((e) => e.anzahl !== undefined) ? g.eintraege.reduce((s, e) => s + (e.anzahl ?? 0), 0) : undefined,
                    g.kurz ?? String(g.titel),
                    true,
                  )}
                {g.eintraege.map((e) => zeile(e.id, e.text, werteVon(e), e.anzahl, e.kurz ?? String(e.text), false, !!gruppen))}
              </div>
            ))}
          </div>
        </>
      )}
    </Aufklapp>
  );
}

// ---------- Einfach-Dropdown ----------

<<<<<<< HEAD
export type EinfachOption = { wert: string; text: ReactNode; kurz?: string; anzahl?: number; href?: string; hinweis?: ReactNode; aus?: boolean };
=======
export type EinfachOption = { wert: string; text: ReactNode; kurz?: string; anzahl?: number; href?: string; hinweis?: ReactNode };
>>>>>>> origin/main

/**
 * Dropdown mit genau einer Auswahl, gleiches Aussehen wie das Mehrfach-Dropdown.
 * Optionen mit `href` sind Links (für Server-Seiten), sonst ruft ein Klick onChange.
 */
export function EinfachDropdown({
  name,
<<<<<<< HEAD
  wert: aussen,
  optionen,
  onChange: melden,
  standard,
  breite = 340,
  feldName,
=======
  wert,
  optionen,
  onChange,
  standard,
  breite = 340,
>>>>>>> origin/main
}: {
  name: string;
  wert: string;
  optionen: EinfachOption[];
  onChange?: (wert: string) => void;
<<<<<<< HEAD
  /** in Formularen: Wert als verstecktes Feld mit diesem Namen mitschicken */
  feldName?: string;
=======
>>>>>>> origin/main
  /** Wert, der als „nicht gefiltert“ gilt (z. B. „alle“): dann ist der Knopf nicht hervorgehoben */
  standard?: string;
  breite?: number;
}) {
<<<<<<< HEAD
  const [intern, setIntern] = useState(aussen);
  const wert = melden || !feldName ? aussen : intern;
  const onChange = (w: string) => (setIntern(w), melden?.(w));
  const akt = optionen.find((o) => o.wert === wert) ?? optionen[0];
  const aktiv = standard !== undefined && wert !== standard;
  return (
    <>
    {feldName && <input type="hidden" name={feldName} value={wert} />}
=======
  const akt = optionen.find((o) => o.wert === wert) ?? optionen[0];
  const aktiv = standard !== undefined && wert !== standard;
  return (
>>>>>>> origin/main
    <Aufklapp
      aktiv={aktiv}
      titel={name}
      breite={breite}
      beschriftung={`${name}: ${akt?.kurz ?? String(akt?.text ?? "")}`}
      knopf={
        <>
          <span className="text-zinc-500 dark:text-zinc-400">{name}</span>
          <span className="min-w-0 truncate font-semibold sm:max-w-64">{akt?.kurz ?? akt?.text}</span>
        </>
      }
    >
      {(schliessen) => (
        <div role="listbox" aria-label={name} className="flex-1 overflow-y-auto overscroll-contain p-1.5">
          {optionen.map((o) => {
            const an = o.wert === wert;
            const klasse = `flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-left hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-accent-500 dark:hover:bg-zinc-800/70 ${
              an ? "font-semibold text-accent-800 dark:text-accent-200" : ""
            } ${o.anzahl === 0 ? "text-zinc-400 dark:text-zinc-500" : ""}`;
            const inhalt = (
              <>
                <Haken zustand={an ? "an" : "aus"} rund />
                <span className="min-w-0 flex-1 leading-snug">
                  {o.text}
                  {o.hinweis && <span className="block text-xs font-normal text-zinc-500">{o.hinweis}</span>}
                </span>
                {o.anzahl !== undefined && <span className="shrink-0 text-xs tabular-nums text-zinc-500">{zahl(o.anzahl)}</span>}
              </>
            );
            return o.href ? (
              <Link key={o.wert} href={o.href} role="option" aria-selected={an} data-start-fokus={an || undefined} className={klasse} onClick={() => schliessen()}>
                {inhalt}
              </Link>
            ) : (
              <button
                key={o.wert}
                type="button"
                role="option"
                aria-selected={an}
<<<<<<< HEAD
                disabled={o.aus}
                data-start-fokus={an || undefined}
                className={`${klasse} disabled:opacity-40`}
                onClick={() => {
                  onChange(o.wert);
=======
                data-start-fokus={an || undefined}
                className={klasse}
                onClick={() => {
                  onChange?.(o.wert);
>>>>>>> origin/main
                  schliessen();
                }}
              >
                {inhalt}
              </button>
            );
          })}
        </div>
      )}
    </Aufklapp>
<<<<<<< HEAD
    </>
=======
>>>>>>> origin/main
  );
}

// ---------- Segment-Schalter ----------

<<<<<<< HEAD
export type SegmentOption = { wert: string; text: ReactNode; anzahl?: number; href?: string; titel?: string; aus?: boolean };

/** 2 bis 5 kurze Möglichkeiten, von denen genau eine gilt. Pfeiltasten wechseln. Mit `href` als Links (Server-Seiten). */
export function Segment({
  name,
  wert: aussen,
  optionen,
  onChange: melden,
  klein = false,
  feldName,
  voll = false,
}: {
  name: string;
  wert: string;
  optionen: SegmentOption[];
  onChange?: (wert: string) => void;
  klein?: boolean;
  /** volle Breite, alle gleich breit (Tabs einer Seite) */
  voll?: boolean;
  /** in Formularen: Wert als verstecktes Feld mit diesem Namen mitschicken (dann auch ohne onChange bedienbar) */
  feldName?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [intern, setIntern] = useState(aussen);
  const wert = melden || !feldName ? aussen : intern;
  const onChange = melden || feldName ? (w: string) => (setIntern(w), melden?.(w)) : undefined;
  const taste = (e: React.KeyboardEvent) => {
    if (!onChange || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const frei = optionen.filter((o) => !o.aus);
    const i = frei.findIndex((o) => o.wert === wert);
    const n = frei[(i + (e.key === "ArrowRight" ? 1 : frei.length - 1)) % frei.length];
    if (n) onChange(n.wert);
    requestAnimationFrame(() => (ref.current?.querySelector('[aria-checked="true"]') as HTMLElement | null)?.focus());
  };
  return (
    <>
    {feldName && <input type="hidden" name={feldName} value={wert} />}
    <div
      ref={ref}
      role="radiogroup"
      aria-label={name}
      onKeyDown={taste}
      className={`${voll ? "grid w-full auto-cols-fr grid-flow-col" : "inline-flex max-w-full flex-wrap"} gap-0.5 rounded-xl bg-zinc-100 p-0.5 dark:bg-zinc-800`}
    >
      {optionen.map((o, i) => {
        const an = o.wert === wert;
        const tabbar = an || (i === 0 && !optionen.some((x) => x.wert === wert));
        const klasse = `tippflaeche inline-flex ${klein ? "min-h-8 px-2.5 text-xs" : voll ? "min-h-9 min-w-0 !whitespace-normal px-1 text-center text-[13px] leading-tight sm:px-3 sm:text-sm" : "min-h-9 px-3 text-sm"} shrink-0 items-center justify-center gap-1.5 rounded-[10px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-accent-500 ${
          an ? "bg-white font-semibold text-accent-700 shadow-sm dark:bg-zinc-950 dark:text-accent-300" : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
=======
export type SegmentOption = { wert: string; text: ReactNode; anzahl?: number; href?: string; titel?: string };

/** 2 bis 4 Möglichkeiten, von denen genau eine gilt. Pfeiltasten wechseln. Mit `href` als Links (Server-Seiten). */
export function Segment({ name, wert, optionen, onChange, klein = false }: { name: string; wert: string; optionen: SegmentOption[]; onChange?: (wert: string) => void; klein?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const taste = (e: React.KeyboardEvent) => {
    if (!onChange || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    const i = optionen.findIndex((o) => o.wert === wert);
    const n = optionen[(i + (e.key === "ArrowRight" ? 1 : optionen.length - 1)) % optionen.length];
    onChange(n.wert);
    requestAnimationFrame(() => (ref.current?.querySelector('[aria-checked="true"]') as HTMLElement | null)?.focus());
  };
  return (
    <div ref={ref} role="radiogroup" aria-label={name} onKeyDown={taste} className="inline-flex max-w-full gap-0.5 overflow-x-auto rounded-xl bg-zinc-100 p-0.5 dark:bg-zinc-800">
      {optionen.map((o) => {
        const an = o.wert === wert;
        const klasse = `tippflaeche inline-flex ${klein ? "min-h-8 px-2.5 text-xs" : "min-h-9 px-3 text-sm"} shrink-0 items-center justify-center gap-1.5 rounded-[10px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-accent-500 ${
          an ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-white" : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
>>>>>>> origin/main
        }`;
        const inhalt = (
          <>
            {o.text}
            {o.anzahl !== undefined && <span className="tabular-nums text-zinc-400">{zahl(o.anzahl)}</span>}
          </>
        );
        return o.href ? (
          <Link key={o.wert} href={o.href} role="radio" aria-checked={an} title={o.titel} className={klasse} scroll={false}>
            {inhalt}
          </Link>
        ) : (
<<<<<<< HEAD
          <button key={o.wert} type="button" role="radio" aria-checked={an} tabIndex={tabbar ? 0 : -1} title={o.titel} disabled={o.aus} className={`${klasse} disabled:opacity-40`} onClick={() => onChange?.(o.wert)}>
=======
          <button key={o.wert} type="button" role="radio" aria-checked={an} tabIndex={an ? 0 : -1} title={o.titel} className={klasse} onClick={() => onChange?.(o.wert)}>
>>>>>>> origin/main
            {inhalt}
          </button>
        );
      })}
    </div>
<<<<<<< HEAD
    </>
=======
>>>>>>> origin/main
  );
}

// ---------- Chips ----------

<<<<<<< HEAD
export type ChipOption = { wert: string; text: ReactNode; anzahl?: number; href?: string; titel?: string; aus?: boolean };
=======
export type ChipOption = { wert: string; text: ReactNode; anzahl?: number; href?: string; titel?: string };
>>>>>>> origin/main

/** Wenige, oft gewechselte Filter. Einfach (ein Wert) oder mehrfach (mehrere). Mit `href` als Links. */
export function Chips({
  name,
  optionen,
  gewaehlt,
  onChange,
}: {
  name: string;
  optionen: ChipOption[];
  gewaehlt: string[];
  onChange?: (wert: string) => void;
}) {
  return (
    <div role="group" aria-label={name} className="flex flex-wrap gap-2">
      {optionen.map((o) => {
        const an = gewaehlt.includes(o.wert);
        const klasse = `chip-wahl tippflaeche ${an ? "chip-wahl-an" : ""}`;
        const inhalt = (
          <>
            {o.text}
            {o.anzahl !== undefined && <span className="tabular-nums opacity-70">{zahl(o.anzahl)}</span>}
          </>
        );
        return o.href ? (
          <Link key={o.wert} href={o.href} aria-current={an ? "true" : undefined} title={o.titel} className={klasse} scroll={false}>
            {inhalt}
          </Link>
        ) : (
<<<<<<< HEAD
          <button key={o.wert} type="button" aria-pressed={an} title={o.titel} disabled={o.aus} className={`${klasse} disabled:opacity-40`} onClick={() => onChange?.(o.wert)}>
=======
          <button key={o.wert} type="button" aria-pressed={an} title={o.titel} className={klasse} onClick={() => onChange?.(o.wert)}>
>>>>>>> origin/main
            {inhalt}
          </button>
        );
      })}
    </div>
  );
}

// ---------- An/Aus-Schalter ----------

/** An oder Aus (z. B. „Mischen“). */
export function Schalter({ an, onChange, text, titel, disabled }: { an: boolean; onChange: (an: boolean) => void; text: ReactNode; titel?: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={an}
      title={titel}
      disabled={disabled}
      onClick={() => onChange(!an)}
      className="tippflaeche inline-flex min-h-9 items-center gap-2 rounded-xl px-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-accent-500 disabled:opacity-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
    >
      <span aria-hidden className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${an ? "bg-accent-600 dark:bg-accent-500" : "bg-zinc-300 dark:bg-zinc-600"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${an ? "left-[18px]" : "left-0.5"}`} />
      </span>
      {text}
    </button>
  );
}
