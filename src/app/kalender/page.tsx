import { Nav } from "@/components/Nav";
import { Fehler } from "@/components/TerminListe";
import { KalenderLegende, KlausurBox, KlausurLeiste, MiniMonat, Monatsblatt, TagesBox, Tagesliste, Umschalter, Wochenraster, zuEintrag, zuEintraege, type Ansicht } from "@/components/Kalender";
import { ladeTermine } from "@/lib/daten";
import { istKlausur } from "@/lib/ical";
import { monatsStart, monatsTage } from "@/lib/kalender";
import { requireUser } from "@/lib/supabase/server";
import { ladeLernplan } from "@/lib/lernplan";
import { ladeWiederholen } from "@/lib/wiederholen";
import { plusTage, tagKey, tagStart, wochenStart } from "@/lib/zeit";

export const dynamic = "force-dynamic";

const datum = (key: string, opt: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("de-DE", { timeZone: "UTC", ...opt }).format(new Date(`${key}T12:00:00Z`));

export default async function Kalender({ searchParams }: { searchParams: Promise<{ w?: string; m?: string; ansicht?: string; tag?: string }> }) {
  const p = await searchParams;
  // ohne Angabe: breit (PC, iPad quer) das Wochenraster, schmal (iPad hoch, Handy) die Liste
  const ansicht = (["woche", "liste", "monat"] as const).find((a) => a === p.ansicht) as Ansicht | undefined;
  const jetzt = new Date();
  const heute = tagKey(jetzt);
  const tagOk = /^\d{4}-\d{2}-\d{2}$/.test(p.tag ?? "") && !Number.isNaN(Date.parse(`${p.tag}T12:00:00Z`)) ? p.tag! : undefined;

  // Woche / Liste
  const n = Number.parseInt(p.w ?? "0", 10) || 0;
  const montag = wochenStart(jetzt, n);
  const woche = Array.from({ length: 7 }, (_, i) => plusTage(montag, i));
  // Liste: in der aktuellen Woche ab heute und 14 Tage weit, sonst die gewählte Woche
  const listenTage = n === 0 ? Array.from({ length: 14 }, (_, i) => plusTage(heute, i)) : woche;

  // Monat
  const basis = tagOk ?? heute;
  const m = Number.parseInt(p.m ?? "0", 10) || 0;
  const monat = monatsStart(basis, m);
  const blatt = monatsTage(monat);
  const wahl = tagOk && m === 0 ? tagOk : monat.slice(0, 7) === heute.slice(0, 7) ? heute : monat;

  const sichtbar = ansicht === "monat" ? blatt : [...woche, ...listenTage];
  const erster = sichtbar.reduce((a, b) => (a < b ? a : b));
  const letzter = sichtbar.reduce((a, b) => (a > b ? a : b));
  const { supabase } = await requireUser();
  // Für den Lernplan braucht es alle Termine bis zur letzten Klausur, nicht nur den sichtbaren Zeitraum
  const von = tagStart(erster < heute ? erster : heute);
  const bisTag = plusTage(heute, 70);
  const bis = tagStart(plusTage(letzter > bisTag ? letzter : bisTag, 1));
  // Kalender und Lernstand gleichzeitig laden (der Lernplan braucht beides)
  const [{ termine: alle, fehler }, lernstand] = await Promise.all([ladeTermine(supabase, von, bis), ladeWiederholen(supabase).catch(() => null)]);
  const plan = await ladeLernplan(supabase, alle, undefined, jetzt, lernstand?.status).catch(() => []);
  const eintraege = zuEintraege([...alle, ...plan]);
  const gesehen = new Set<string>();
  const klausuren = alle
    .filter((t) => istKlausur(t) && t.ende > jetzt)
    .map(zuEintrag)
    .filter((k) => !gesehen.has(k.kurs + k.tag) && gesehen.add(k.kurs + k.tag))
    .slice(0, 6);

  const mitAnsicht = (q: string) => `/kalender?${ansicht ? `ansicht=${ansicht}${q ? "&" : ""}` : ""}${q}`.replace(/\?$/, "");
  const nav =
    ansicht === "monat"
      ? { zurueck: `/kalender?ansicht=monat&m=${m - 1}${tagOk ? `&tag=${tagOk}` : ""}`, weiter: `/kalender?ansicht=monat&m=${m + 1}${tagOk ? `&tag=${tagOk}` : ""}`, istHeute: m === 0 && !tagOk }
      : { zurueck: mitAnsicht(`w=${n - 1}`), weiter: mitAnsicht(`w=${n + 1}`), istHeute: n === 0 };
  const wochenText = `${datum(woche[0], { day: "numeric", month: woche[0].slice(5, 7) === woche[6].slice(5, 7) ? undefined : "long" })}${woche[0].slice(5, 7) === woche[6].slice(5, 7) ? "." : ""} – ${datum(woche[6], { day: "numeric", month: "long" })}`;
  const listenText = n === 0 ? "Ab heute, die nächsten 14 Tage" : wochenText;

  const raster = <Wochenraster tage={woche} eintraege={eintraege} heute={heute} jetzt={jetzt} />;
  const liste = (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <Tagesliste tage={listenTage} eintraege={eintraege} heute={heute} />
      <aside className="hidden flex-col gap-4 lg:flex">
        <MiniMonat monat={monatsStart(listenTage[0])} heute={heute} klausuren={klausuren} />
        <KlausurBox klausuren={klausuren} heute={heute} />
      </aside>
    </div>
  );

  return (
    <>
      <Nav />
      <main className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 lg:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="seitentitel">Kalender</h1>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {ansicht === "monat" ? (
                datum(monat, { month: "long", year: "numeric" })
              ) : ansicht === "woche" ? (
                wochenText
              ) : ansicht === "liste" ? (
                listenText
              ) : (
                <>
                  <span className="hidden lg:inline">{wochenText}</span>
                  <span className="lg:hidden">{listenText}</span>
                </>
              )}
            </p>
          </div>
          <Umschalter ansicht={ansicht} zurueck={nav.zurueck} weiter={nav.weiter} heuteLink={mitAnsicht("")} istHeute={nav.istHeute} />
        </div>
        <Fehler fehler={fehler} />
        {ansicht === "monat" ? (
          <>
            <KlausurLeiste klausuren={klausuren} heute={heute} className="lg:hidden" />
            <KalenderLegende />
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
              <Monatsblatt monat={monat} eintraege={eintraege} heute={heute} wahl={wahl} linkFuer={(k) => `/kalender?ansicht=monat&tag=${k}`} />
              <aside className="flex flex-col gap-4">
                <TagesBox tag={wahl} eintraege={eintraege} />
                <div className="hidden lg:block">
                  <KlausurBox klausuren={klausuren} heute={heute} />
                </div>
              </aside>
            </div>
          </>
        ) : ansicht === "woche" ? (
          <>
            <KlausurLeiste klausuren={klausuren} heute={heute} />
            <KalenderLegende />
            <div className="overflow-x-auto">
              <div className="min-w-[44rem]">{raster}</div>
            </div>
          </>
        ) : ansicht === "liste" ? (
          <>
            <KlausurLeiste klausuren={klausuren} heute={heute} className="lg:hidden" />
            {liste}
          </>
        ) : (
          <>
            <KlausurLeiste klausuren={klausuren} heute={heute} />
            <div className="hidden flex-col gap-4 lg:flex">
              <KalenderLegende />
              {raster}
            </div>
            <div className="lg:hidden">{liste}</div>
          </>
        )}
      </main>
    </>
  );
}
