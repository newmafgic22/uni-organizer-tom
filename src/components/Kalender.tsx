import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { istFrist, istKlausur, type Termin } from "@/lib/ical";
import { kurz, kursFarbeBekannt } from "@/lib/farben";
import { anzeigeName } from "@/lib/lernen";
import { inTagen, monatsTage, spalten, tageBis } from "@/lib/kalender";
import { fmtZeit, plusTage, tagKey, tagStart } from "@/lib/zeit";

export type Typ = "klausur" | "lernblock" | "frist" | "termin";
export type Eintrag = {
  id: string;
  typ: Typ;
  /** Kurzname des Kurses bzw. Titel des Termins */
  kurs: string;
  /** z. B. "Kapitel 29–35" beim Lernblock, "Übung" bei Vorlesungen */
  zusatz: string;
  start: Date;
  ende: Date;
  ganztags: boolean;
  ort?: string;
  farbe: string;
  link?: string;
  /** Tag, an dem der Eintrag angezeigt wird (Starttag, auch wenn er über Mitternacht geht; Fristen am Tag des Fristendes) */
  tag: string;
};

const GRAU = "#9aa2b1";
const WOCHENTAGE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const farbVar = (farbe: string) => ({ "--c": farbe }) as CSSProperties;
const datum = (key: string, opt: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("de-DE", { timeZone: "UTC", ...opt }).format(new Date(`${key}T12:00:00Z`));

export function zuEintrag(t: Termin): Eintrag {
  const klausur = istKlausur(t);
  const roh = kurz(t.quelle === "portal2" || t.quelle === "ilias" || t.kategorie === "Prüfung" ? anzeigeName(t.titel) : t.titel).replace(/^\p{Extended_Pictographic}️?\s*/u, "");
  const dauer = t.ende.getTime() - t.start.getTime();
  const frist = istFrist(t);
  const typ: Typ = klausur ? "klausur" : t.quelle === "lernplan" ? "lernblock" : frist ? "frist" : "termin";
  const teil = typ === "lernblock" ? roh.match(/^([^:]+):\s*(.+)$/) : null;
  return {
    id: t.id,
    typ,
    kurs: (teil ? teil[1] : roh).replace(/ÜBUNG/g, "Übung"),
    zusatz: teil ? teil[2] : "",
    start: t.start,
    ende: t.ende,
    ganztags: t.ganztags,
    ort: t.ort?.split(/[,(]/)[0].trim() || undefined,
    farbe: kursFarbeBekannt(t.titel) ?? GRAU,
    link: t.quelle === "lernplan" ? t.beschreibung?.match(/https?:\/\/\S+/)?.[0].replace(/^https?:\/\/[^/]+/, "") : undefined,
    // Frist bis 0:00 Uhr zählt noch zum Vortag ("bis 24:00")
    tag: tagKey(typ === "frist" && dauer > 0 ? new Date(t.ende.getTime() - 1) : t.start),
  };
}

const anzeigeZeit = (e: Eintrag) => (e.typ === "frist" ? e.ende : e.start).getTime();

/** Termine für die Ansichten vorbereiten: mehrtägige Ganztags-Termine stehen an jedem ihrer Tage,
 *  Fristen am Tag des Fristendes; sortiert nach der angezeigten Uhrzeit. */
export function zuEintraege(termine: Termin[]): Eintrag[] {
  const out: Eintrag[] = [];
  for (const t of termine) {
    const e = zuEintrag(t);
    out.push(e);
    if (!t.ganztags || e.typ === "frist") continue;
    const letzter = tagKey(new Date(t.ende.getTime() - 1));
    let k = e.tag;
    for (let i = 1; i < 62 && k < letzter; i++) {
      k = plusTage(k, 1);
      out.push({ ...e, id: `${e.id}#${i}`, tag: k });
    }
  }
  return out.sort((a, b) => (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : Number(b.ganztags) - Number(a.ganztags) || anzeigeZeit(a) - anzeigeZeit(b)));
}

const zeit = (e: Eintrag) => (e.ganztags ? "ganztags" : e.typ === "frist" ? `bis ${fmtZeit(e.ende).replace(/^00:00$/, "24:00")}` : `${fmtZeit(e.start)} – ${fmtZeit(e.ende)}`);
const name = (e: Eintrag) => (e.typ === "klausur" ? `Klausur ${e.kurs}` : e.typ === "frist" ? `Frist: ${e.kurs}` : e.kurs);
const voll = (e: Eintrag) => `${name(e)}${e.zusatz ? `: ${e.zusatz}` : ""} · ${zeit(e)}${e.ort ? ` · ${e.ort}` : ""}`;

function Huelle({ e, className, style, children }: { e: Eintrag; className: string; style?: CSSProperties; children: ReactNode }) {
  const s = { ...farbVar(e.farbe), ...style };
  return e.link ? (
    <a href={e.link} className={`${className} transition hover:brightness-110`} style={s} title={voll(e)}>
      {children}
    </a>
  ) : (
    <div className={className} style={s} title={voll(e)}>
      {children}
    </div>
  );
}

// ---------- Kopf: Umschalter, Klausur-Leiste, Legende ----------

export type Ansicht = "woche" | "liste" | "monat";
const AN = "bg-accent-50 font-medium text-accent-700 dark:bg-accent-500/15 dark:text-accent-300";
const AN_PC = "lg:bg-accent-50 lg:font-medium lg:text-accent-700 lg:dark:bg-accent-500/15 lg:dark:text-accent-300";
const AN_SCHMAL = "max-lg:bg-accent-50 max-lg:font-medium max-lg:text-accent-700 max-lg:dark:bg-accent-500/15 max-lg:dark:text-accent-300";
const LEISTE = "flex items-center gap-0.5 rounded-xl border border-zinc-200 bg-white p-1 text-sm shadow-sm dark:border-zinc-700 dark:bg-zinc-900";
const KNOPF = "rounded-lg px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800";

const Pfeil = ({ links }: { links?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={links ? "M10 3 5 8l5 5" : "m6 3 5 5-5 5"} />
  </svg>
);

/** ansicht = undefined: automatisch (breit: Woche, schmal: Liste) */
export function Umschalter({ ansicht, zurueck, weiter, heuteLink, istHeute }: { ansicht?: Ansicht; zurueck: string; weiter: string; heuteLink: string; istHeute: boolean }) {
  const aktiv = (a: Ansicht) => (ansicht ? (ansicht === a ? AN : "") : a === "woche" ? AN_PC : a === "liste" ? AN_SCHMAL : "");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className={LEISTE}>
        {(["woche", "liste", "monat"] as const).map((a) => (
          <Link key={a} href={`/kalender?ansicht=${a}`} className={`${KNOPF} ${aktiv(a)}`}>
            {a === "woche" ? "Woche" : a === "liste" ? "Liste" : "Monat"}
          </Link>
        ))}
      </div>
      <div className={LEISTE}>
        <Link className={`${KNOPF} !px-2`} href={zurueck} aria-label="Zurück"><Pfeil links /></Link>
        <Link className={`${KNOPF} ${istHeute ? AN : ""}`} href={heuteLink}>Heute</Link>
        <Link className={`${KNOPF} !px-2`} href={weiter} aria-label="Weiter"><Pfeil /></Link>
      </div>
    </div>
  );
}

export function KlausurLeiste({ klausuren, heute, className = "" }: { klausuren: Eintrag[]; heute: string; className?: string }) {
  if (!klausuren.length) return null;
  return (
    <div className={`flex gap-2 overflow-x-auto pb-1 lg:flex-wrap ${className}`}>
      {klausuren.map((k, i) => (
        <div key={k.id} style={farbVar(k.farbe)} className={`flex shrink-0 items-center gap-2 rounded-xl border bg-white px-3 py-1.5 text-sm dark:bg-zinc-900 ${i === 0 ? "border-(--c)" : "border-zinc-200 dark:border-zinc-800"}`}>
          <span className="h-2.5 w-2.5 rounded-full bg-(--c)" aria-hidden />
          <b className="font-semibold">{k.kurs}</b>
          <span className="text-zinc-500 tabular-nums dark:text-zinc-400">
            {inTagen(tageBis(heute, k.tag))} · {datum(k.tag, { weekday: "short", day: "numeric", month: "numeric" })}
          </span>
        </div>
      ))}
    </div>
  );
}

export function KlausurBox({ klausuren, heute }: { klausuren: Eintrag[]; heute: string }) {
  if (!klausuren.length) return null;
  return (
    <section className="karte !p-4">
      <h2 className="abschnitt">Nächste Klausuren</h2>
      <ul className="mt-3 flex flex-col gap-2.5 text-sm">
        {klausuren.map((k) => (
          <li key={k.id} className="grid grid-cols-[0.625rem_1fr_auto] items-center gap-2" style={farbVar(k.farbe)}>
            <span className="h-2.5 w-2.5 rounded-full bg-(--c)" aria-hidden />
            <span className="min-w-0 truncate">
              <b className="font-semibold">{k.kurs}</b>
              <span className="text-zinc-500 dark:text-zinc-400"> · {datum(k.tag, { day: "numeric", month: "numeric" })}{k.ganztags ? "" : `, ${fmtZeit(k.start)}`}</span>
            </span>
            <span className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">{inTagen(tageBis(heute, k.tag))}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function KalenderLegende() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400" style={farbVar(GRAU)}>
      <span className="flex items-center gap-1.5"><span className="kal-termin h-3 w-5 rounded-[4px]" />Vorlesung / Übung</span>
      <span className="flex items-center gap-1.5"><span className="kal-lernblock h-3 w-5 rounded-[4px]" />Lernblock</span>
      <span className="flex items-center gap-1.5"><span className="kal-klausur h-3 w-5 rounded-[4px]" />Klausur</span>
    </div>
  );
}

// ---------- A: Wochenraster ----------

const H = 46; // Pixel pro Stunde

export function Wochenraster({ tage, eintraege, heute, jetzt }: { tage: string[]; eintraege: Eintrag[]; heute: string; jetzt: Date }) {
  const proTag = tage.map((k) => {
    const start0 = tagStart(k).getTime();
    const liste = eintraege.filter((e) => e.tag === k);
    const ganz = liste.filter((e) => e.ganztags);
    const zeitlich = liste
      .filter((e) => !e.ganztags)
      .map((e) => {
        // Fristen: halbe Stunde vor dem Fristende. Sehr späte Einträge (z. B. 23:55) bleiben als halbe Stunde sichtbar
        const endeMin = (e.ende.getTime() - start0) / 60_000;
        const von = Math.max(0, Math.min(e.typ === "frist" ? endeMin - 30 : (e.start.getTime() - start0) / 60_000, 23.5 * 60));
        const bis = Math.min(Math.max(endeMin, von + 30), 24 * 60);
        return { e, von, bis };
      });
    return { k, ganz, zeitlich };
  });
  const alle = proTag.flatMap((t) => t.zeitlich);
  const vonH = Math.min(8, ...alle.map((x) => Math.floor(x.von / 60)));
  const bisH = Math.max(20, ...alle.map((x) => Math.ceil(x.bis / 60)));
  const stunden = Array.from({ length: bisH - vonH }, (_, i) => vonH + i);
  const hatGanz = proTag.some((t) => t.ganz.length);
  const jetztMin = (jetzt.getTime() - tagStart(heute).getTime()) / 60_000;
  const y = (min: number) => ((min - vonH * 60) / 60) * H;

  return (
    <div className="grid grid-cols-[2.75rem_repeat(7,minmax(0,1fr))] overflow-hidden rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="border-b border-zinc-200/80 dark:border-zinc-800" />
      {proTag.map(({ k, ganz }, i) => (
        <div key={k} className={`min-w-0 border-b border-l border-zinc-200/80 px-1.5 py-2 text-center text-sm dark:border-zinc-800 ${k === heute ? "bg-accent-500/5" : ""}`}>
          <span className={`font-semibold ${k === heute ? "text-accent-600 dark:text-accent-400" : k < heute ? "text-zinc-400 dark:text-zinc-500" : ""}`}>{WOCHENTAGE[i]}</span>{" "}
          <span className={k === heute ? "rounded-full bg-accent-600 px-1.5 py-0.5 text-xs font-semibold text-white dark:bg-accent-500" : "text-xs text-zinc-500 tabular-nums dark:text-zinc-400"}>
            {datum(k, { day: "numeric", month: "numeric" })}
          </span>
          {hatGanz && (
            <div className="mt-1.5 flex min-h-5 flex-col gap-1 text-left">
              {ganz.map((e) => (
                <Huelle key={e.id} e={e} className={`kal-${e.typ === "frist" ? "termin" : e.typ} block truncate rounded-md px-1.5 py-0.5 text-[11px] font-semibold`}>
                  {name(e)}
                </Huelle>
              ))}
            </div>
          )}
        </div>
      ))}
      <div className="relative" style={{ height: stunden.length * H }}>
        {stunden.slice(1).map((h) => (
          <span key={h} className="absolute right-1.5 -translate-y-1/2 text-[10.5px] text-zinc-400 tabular-nums dark:text-zinc-500" style={{ top: (h - vonH) * H }}>
            {h}:00
          </span>
        ))}
      </div>
      {proTag.map(({ k, zeitlich }) => {
        const lage = spalten(zeitlich);
        return (
          <div key={k} className={`kal-spalte relative min-w-0 border-l border-zinc-200/80 dark:border-zinc-800 ${k === heute ? "bg-accent-500/5" : ""}`} style={{ height: stunden.length * H, "--h": `${H}px` } as CSSProperties}>
            {zeitlich.map(({ e, von, bis }, i) => {
              const hoehe = y(bis) - y(von) - 2;
              const breite = 100 / lage[i].von;
              return (
                <Huelle
                  key={e.id}
                  e={e}
                  className={`kal-${e.typ === "frist" ? "termin" : e.typ} absolute block overflow-hidden rounded-md px-1.5 py-1 text-[11.5px] leading-tight ${k < heute ? "opacity-55" : ""}`}
                  style={{ top: y(von), height: hoehe, left: `calc(${lage[i].spalte * breite}% + 2px)`, width: `calc(${breite}% - 4px)` }}
                >
                  <b className="block truncate font-semibold">{name(e)}</b>
                  {e.zusatz && hoehe > 30 && <span className="block truncate">{e.zusatz}</span>}
                  {hoehe > (e.zusatz ? 46 : 30) && <span className="kal-neben block truncate text-[10.5px] tabular-nums">{zeit(e).replace(/ – /, "–")}</span>}
                  {e.ort && hoehe > (e.zusatz ? 60 : 46) && <span className="kal-neben block truncate text-[10.5px]">{e.ort}</span>}
                </Huelle>
              );
            })}
            {k === heute && jetztMin >= vonH * 60 && jetztMin <= bisH * 60 && (
              <div className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-red-500" style={{ top: y(jetztMin) }}>
                <span className="absolute -top-[3px] -left-1 h-2 w-2 rounded-full bg-red-500" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------- B: Tagesliste ----------

function Zeile({ e, schmal }: { e: Eintrag; schmal?: boolean }) {
  const klausur = e.typ === "klausur";
  const spaltenKlasse = schmal ? "grid-cols-[0.75rem_1fr]" : "grid-cols-[0.75rem_1fr] sm:grid-cols-[6.5rem_0.75rem_1fr_auto]";
  return (
    <Huelle e={e} className={`grid items-center gap-x-2 rounded-lg px-2 py-1.5 text-sm ${spaltenKlasse} ${klausur ? "kal-klausur font-semibold" : e.link ? "hover:bg-zinc-100 dark:hover:bg-zinc-800" : ""}`}>
      <time className={`kal-neben col-start-2 row-start-1 text-xs tabular-nums ${schmal ? "" : "sm:col-start-1"} ${klausur ? "" : "text-zinc-500 dark:text-zinc-400"}`}>{zeit(e)}</time>
      <span className={`col-start-1 row-start-1 h-2.5 w-2.5 rounded-full ${schmal ? "" : "sm:col-start-2"} ${klausur ? "bg-zinc-900" : e.typ === "lernblock" ? "border-2 border-(--c)" : "bg-(--c)"}`} aria-hidden />
      <span className={`col-start-2 min-w-0 break-words ${schmal ? "" : "sm:col-start-3 sm:row-start-1"}`}>
        {e.typ === "lernblock" ? (
          <>
            <b className="font-semibold">{e.kurs}</b> <span className="text-zinc-500 dark:text-zinc-400">lernen: {e.zusatz}</span>
          </>
        ) : (
          name(e)
        )}
      </span>
      {e.ort && <span className={`kal-neben col-start-2 truncate text-xs ${schmal ? "" : "sm:col-start-4 sm:row-start-1"} ${klausur ? "" : "text-zinc-500 dark:text-zinc-400"}`}>{e.ort}</span>}
    </Huelle>
  );
}

/** Einträge eines Tages untereinander (auch für die Startseite) */
export function EintragListe({ eintraege, leer }: { eintraege: Eintrag[]; leer: string }) {
  if (!eintraege.length) return <p className="py-2 text-sm text-zinc-500 dark:text-zinc-400">{leer}</p>;
  return (
    <div className="-mx-2 flex min-w-0 flex-col gap-0.5">
      {eintraege.map((e) => <Zeile key={e.id} e={e} />)}
    </div>
  );
}

export function Tagesliste({ tage, eintraege, heute, rahmen = true }: { tage: string[]; eintraege: Eintrag[]; heute: string; rahmen?: boolean }) {
  return (
    <div className={rahmen ? "karte !py-1" : ""}>
      {tage.map((k) => {
        const liste = eintraege.filter((e) => e.tag === k);
        const n = tageBis(heute, k);
        return (
          <section key={k} className={`grid gap-x-3 gap-y-1 border-t border-zinc-100 py-3 first:border-t-0 sm:grid-cols-[5.5rem_1fr] dark:border-zinc-800 ${k < heute ? "opacity-60" : ""}`}>
            <h2 className={`text-sm leading-tight font-semibold ${k === heute ? "text-accent-600 dark:text-accent-400" : ""}`}>
              {n === 0 ? "Heute" : n === 1 ? "Morgen" : datum(k, { weekday: "long" })}
              <span className="ml-2 text-xs font-normal text-zinc-500 sm:ml-0 sm:block dark:text-zinc-400">{datum(k, { weekday: "short", day: "numeric", month: "numeric" })}</span>
            </h2>
            <div className="flex min-w-0 flex-col gap-0.5">
              {liste.length ? liste.map((e) => <Zeile key={e.id} e={e} />) : <p className="px-2 py-1.5 text-sm text-zinc-400 dark:text-zinc-500">frei</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

// ---------- C: Monat ----------

export function MiniMonat({ monat, heute, klausuren }: { monat: string; heute: string; klausuren: Eintrag[] }) {
  const farbe = new Map(klausuren.map((k) => [k.tag, k.farbe]));
  return (
    <section className="karte !p-4">
      <h2 className="abschnitt">{datum(monat, { month: "long", year: "numeric" })}</h2>
      <div className="mt-2 grid grid-cols-7 gap-0.5 text-center text-xs tabular-nums">
        {WOCHENTAGE.map((t) => (
          <span key={t} className="py-1 text-[10.5px] text-zinc-400 dark:text-zinc-500">{t}</span>
        ))}
        {monatsTage(monat).map((k) => (
          <Link key={k} href={`/kalender?ansicht=monat&tag=${k}`} className={`relative rounded-md pt-1 pb-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 ${k === heute ? "!bg-accent-600 font-bold text-white dark:!bg-accent-500" : k.slice(0, 7) !== monat.slice(0, 7) ? "text-zinc-300 dark:text-zinc-600" : ""}`}>
            {Number(k.slice(8))}
            {farbe.has(k) && <span className="absolute bottom-0.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full" style={{ background: farbe.get(k) }} />}
          </Link>
        ))}
      </div>
    </section>
  );
}

export function Monatsblatt({ monat, eintraege, heute, wahl, linkFuer }: { monat: string; eintraege: Eintrag[]; heute: string; wahl: string; linkFuer: (tag: string) => string }) {
  const tage = monatsTage(monat);
  return (
    <div className="grid grid-cols-7 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      {WOCHENTAGE.map((t) => (
        <div key={t} className="px-2 py-1.5 text-xs text-zinc-500 dark:text-zinc-400">{t}</div>
      ))}
      {tage.map((k, i) => {
        const liste = eintraege.filter((e) => e.tag === k);
        const klausuren = liste.filter((e) => e.typ === "klausur");
        const termine = liste.filter((e) => e.typ === "termin" || e.typ === "frist");
        const lern = liste.filter((e) => e.typ === "lernblock");
        const aus = k.slice(0, 7) !== monat.slice(0, 7);
        return (
          <Link
            key={k}
            href={linkFuer(k)}
            scroll={false}
            aria-label={datum(k, { weekday: "long", day: "numeric", month: "long" })}
            className={`flex min-h-[4.5rem] min-w-0 flex-col gap-1 border-t border-zinc-200/80 p-1.5 text-[11.5px] transition hover:bg-zinc-50 lg:min-h-24 dark:border-zinc-800 dark:hover:bg-zinc-800/50 ${i % 7 ? "border-l" : ""} ${k === wahl ? "bg-accent-500/10 ring-2 ring-accent-500 ring-inset" : ""}`}
          >
            <span className={`self-start text-xs font-semibold tabular-nums ${k === heute ? "rounded-full bg-accent-600 px-1.5 text-white dark:bg-accent-500" : aus ? "text-zinc-300 dark:text-zinc-600" : k < heute ? "text-zinc-400 dark:text-zinc-500" : ""}`}>{Number(k.slice(8))}</span>
            {klausuren.map((e) => (
              <span key={e.id} className="kal-klausur overflow-hidden rounded-[5px] px-1 py-px font-semibold whitespace-nowrap lg:px-1.5 lg:text-ellipsis" style={farbVar(e.farbe)}>
                {e.kurs}
                {!e.ganztags && <span className="hidden lg:inline"> · {fmtZeit(e.start)}</span>}
              </span>
            ))}
            {termine.length > 0 && (
              <span className={`flex flex-wrap gap-[3px] ${k < heute ? "opacity-50" : ""}`}>
                {termine.map((e) => <span key={e.id} className="h-[5px] w-3.5 rounded-full" style={{ background: e.farbe }} />)}
              </span>
            )}
            {lern.length > 0 && (
              <span className="flex flex-wrap gap-[3px]">
                {lern.map((e) => <span key={e.id} className="h-[7px] w-3.5 rounded-full border-[1.5px]" style={{ borderColor: e.farbe }} />)}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

export function TagesBox({ tag, eintraege }: { tag: string; eintraege: Eintrag[] }) {
  const liste = eintraege.filter((e) => e.tag === tag);
  return (
    <section className="karte !p-4">
      <h2 className="abschnitt">{datum(tag, { weekday: "long", day: "numeric", month: "long" })}</h2>
      <div className="mt-2 flex flex-col gap-0.5">
        {liste.length ? liste.map((e) => <Zeile key={e.id} e={e} schmal />) : <p className="py-1.5 text-sm text-zinc-400 dark:text-zinc-500">Nichts eingetragen.</p>}
      </div>
    </section>
  );
}
