import Link from "next/link";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { istMitglied } from "@/lib/allowed";
import { STATUS_TEXT, anzeigeName, kurzTitel, sehrKurzTitel } from "@/lib/lernen";
import { titelAufraeumen } from "@/lib/einreihen";
import { Ring } from "@/components/Ring";
import { OfflineSpeichern } from "@/components/Offline";
import { natSort } from "@/lib/material";
import { ladeWiederholen } from "@/lib/wiederholen";
import { fmtDatum } from "@/lib/zeit";
import { kurz, kursFarbe } from "@/lib/farben";
import { sofortBearbeiten, nochmal, altklausurenEinreihen, fachSchalten } from "./actions";
import { ladeErledigt, type ErledigtInfo } from "@/lib/erledigt";
import { echteKlausurenFuer } from "@/lib/echteKlausuren";
import { altklausurTermine, istUebungsTitel } from "@/lib/altklausur";
import { fachVon, ladeFaecher } from "@/lib/gliederung";
import { ladeMitglieder } from "@/lib/gruppeDaten";
import { hatFormeln } from "@/lib/formeln";
import { hatSpickzettel } from "@/lib/spickzettel";
import { klausurDatumMitZweit } from "@/lib/zweittermine";
import { PartnerLernt, TimerKnopf } from "@/components/LernHinweise";

export const dynamic = "force-dynamic";

type Zeile = {
  id: string;
  titel: string;
  status: string;
  sofort: boolean;
  klausur_am: string | null;
  fehler: string | null;
  course_id: string;
  art: string | null;
  courses: { name: string } | null;
};

export default async function Lernen({ searchParams }: { searchParams: Promise<{ hinweis?: string }> }) {
  const { hinweis } = await searchParams;
  const { supabase, user } = await requireUser();
  const mitglied = istMitglied(user);
  // alles gleichzeitig laden. Lernstand je Thema: wie viele Fragen sitzen (zuletzt gewusst), wie viele geübt
  const [{ data }, { status }, { data: kmats }, faecher, mitglieder, erledigt] = await Promise.all([
    supabase
      .from("lernthemen")
      .select("id, titel, status, sofort, klausur_am, fehler, course_id, art, material_id, courses(name)")
      .order("created_at"),
    // alle Fächer (auch erledigte), damit ihr Lernstand sichtbar bleibt
    ladeWiederholen(supabase, undefined, undefined, false, undefined, false),
    // Altklausur-Dateien je Kurs (für "Altklausuren aufbereiten")
    supabase.from("materials").select("id, course_id, ordner, dateiname").or("ordner.ilike.*klausur*,dateiname.ilike.*klausur*").limit(1000),
    ladeFaecher(supabase).catch(() => []),
    user ? ladeMitglieder(supabase, user.id).catch(() => []) : Promise.resolve([]),
    // Fächer, deren Klausur vorbei ist (pro Person, von Hand umschaltbar)
    ladeErledigt(supabase).catch(() => new Map<string, ErledigtInfo>()),
  ]);
  const themen = (data ?? []) as unknown as Zeile[];
  // alte Dateinamen-Titel einmalig aufräumen
  const neueTitel = mitglied ? new Map<string, string>() : await titelAufraeumen(supabase, themen).catch(() => new Map<string, string>());
  for (const t of themen) {
    t.titel = neueTitel.get(t.id) ?? t.titel;
    // erster Termin vorbei: bis zum Zweittermin zählen
    t.klausur_am = klausurDatumMitZweit(t.courses?.name ?? "", t.klausur_am, mitglied);
  }
  const altOffen = new Map<string, number>();
  const themenMaterial = new Set(themen.map((t) => `${t.course_id}`));
  for (const kid of new Set((kmats ?? []).map((m) => m.course_id))) {
    if (!themenMaterial.has(kid)) continue; // nur Kurse, die schon Lernthemen haben
    const belegt = new Set((data ?? []).filter((t) => (t as unknown as Zeile).course_id === kid).map((t) => (t as unknown as { material_id?: string }).material_id));
    const n = altklausurTermine((kmats ?? []).filter((m) => m.course_id === kid)).filter((x) => !belegt.has(x.haupt.id)).length;
    if (n) altOffen.set(kid, n);
  }
  const stand: Record<string, { sitzt: number; geuebt: number; n: number }> = {};
  for (const x of status) {
    const q = (stand[x.thema_id] ??= { sitzt: 0, geuebt: 0, n: 0 });
    q.n++;
    if (!x.neu) q.geuebt++;
    if (x.serie >= 1) q.sitzt++;
  }
  const kursVonThema = new Map(((data ?? []) as unknown as Zeile[]).map((t) => [t.id, t.course_id]));
  const istErledigt = (kid: string | undefined) => !!(kid && erledigt.get(kid)?.erledigt);
  const schwach = status.filter((x) => !x.neu && x.serie === 0 && !istErledigt(kursVonThema.get(x.thema_id))).length;

  const kurse = new Map<string, Zeile[]>();
  themen.forEach((t) => {
    const k = t.courses?.name ? anzeigeName(t.courses.name) : "Sonstiges";
    if (!kurse.has(k)) kurse.set(k, []);
    kurse.get(k)!.push(t);
  });
  const reihen = [...kurse.entries()].sort(([a, x], [b, y]) => {
    // erledigte Fächer (Klausur vorbei) nach unten
    const ea = Number(istErledigt(x[0]?.course_id));
    const eb = Number(istErledigt(y[0]?.course_id));
    if (ea !== eb) return ea - eb;
    const ka = x.find((t) => t.klausur_am)?.klausur_am ?? "9999";
    const kb = y.find((t) => t.klausur_am)?.klausur_am ?? "9999";
    return ka.localeCompare(kb) || natSort(a, b);
  });
  const wartend = themen.filter((t) => t.status === "wartet").length;

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="seitentitel">Lernen</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <OfflineSpeichern
              urls={[
                "/",
                "/lernen",
                "/lernen/wiederholen",
                "/lernen/wiederholen?neu=1",
                "/lernen/karteikarten",
                "/lernen/formeln",
                ...faecher.flatMap((f) => [
                  `/lernen/fach/${f.id}`,
                  ...f.kapitel.map((k) => `/lernen/fach/${f.id}/${k.nr}`),
                  `/lernen/mindmap?kurs=${f.id}`,
                  `/lernen/karteikarten?fach=${f.id}`,
                  ...(hatFormeln(f.name) ? [`/lernen/formeln?kurs=${f.id}`] : []),
                  ...(hatSpickzettel(f.name) ? [`/lernen/spickzettel?kurs=${f.id}`] : []),
                ]),
                ...themen.filter((t) => t.status === "fertig").flatMap((t) => [`/lernen/${t.id}`, `/lernen/${t.id}?tab=katalog`, `/lernen/${t.id}?tab=aufgaben`]),
              ]}
            />
            <TimerKnopf faecher={faecher.map((f) => ({ id: f.id, name: kurz(f.name) }))} />
            <Link href="/lernen/karteikarten" className="knopf-2">
              🗂️ Karteikarten
            </Link>
            <Link href="/lernen/glossar" className="knopf-2">
              Glossar
            </Link>
            <Link href="/lernen/fakten" className="knopf-2">
              Kurs-Fakten
            </Link>
            <Link href="/lernen/noten" className="knopf-2">
              Notenrechner
            </Link>
            <Link href="/lernen/statistik" className="knopf-2">
              Lernzeit
            </Link>
            <Link href="/lernen/simulation/verlauf" className="knopf-2">
              Simulationen
            </Link>
            {schwach > 0 && (
              <Link href="/lernen/wiederholen?schwach=1" className="knopf-2 !border-red-300 !text-red-600 dark:!border-red-500/40 dark:!text-red-400">
                Schwächen üben ({schwach})
              </Link>
            )}
            <Link href="/lernen/wiederholen" className="knopf">
              Heute wiederholen
            </Link>
          </div>
        </div>
        {user && mitglieder.length > 1 && <PartnerLernt personen={mitglieder.map((m) => ({ id: m.id, name: m.name }))} ichId={user.id} />}
        {hinweis === "sofort-voll" && (
          <p className="karte text-sm text-amber-600">Es sind schon 2 Themen vorgezogen. Warte, bis die fertig sind.</p>
        )}
        {!themen.length && (
          <p className="karte text-sm text-zinc-500">
            Noch keine Themen. Geh auf <Link href="/material" className="underline">Material</Link>, öffne einen Kurs und klick bei einer Vorlesung
            auf <b>+ Lernmaterial</b>. Claude erstellt daraus Zusammenfassung, Abfragekatalog und Übungsaufgaben.
          </p>
        )}
        {wartend > 0 && (
          <p className="flex items-start gap-2 rounded-2xl border border-accent-200 bg-accent-50 px-4 py-3 text-sm text-accent-900 dark:border-accent-500/30 dark:bg-accent-500/10 dark:text-accent-200">
            <span className="mt-1 h-2 w-2 shrink-0 animate-pulse rounded-full bg-accent-500" aria-hidden />
            <span>
              {wartend} {wartend === 1 ? "Thema" : "Themen"} in der Warteschlange. Der Lernlauf arbeitet sie nacheinander ab (vorgezogene zuerst, dann nach
              Klausurtermin) und macht nach einem Claude-Limit automatisch weiter.
            </span>
          </p>
        )}
        {reihen.map(([kurs, liste], i) => {
          const farbe = kursFarbe(kurs);
          const fertig = liste.filter((t) => t.status === "fertig");
          const summe = fertig.reduce((a, t) => ({ s: a.s + (stand[t.id]?.sitzt ?? 0), n: a.n + (stand[t.id]?.n ?? 0) }), { s: 0, n: 0 });
          const p = summe.n ? Math.round((summe.s / summe.n) * 100) : 0;
          const kid = liste[0].course_id;
          const fach = fachVon(faecher, kid);
          const erl = erledigt.get(kid);
          const istErl = !!erl?.erledigt;
          const echte = echteKlausurenFuer(kurs);
          // Themen nach Kapiteln der Fach-Zusammenfassung, sonst Vorlesungen/Altklausuren
          const vorlesungen = liste.filter((t) => t.art !== "altklausur");
          const klausuren = liste.filter((t) => t.art === "altklausur" && !istUebungsTitel(t.titel)).sort((a, b) => natSort(a.titel, b.titel));
          const blaetter = liste.filter((t) => t.art === "altklausur" && istUebungsTitel(t.titel)).sort((a, b) => natSort(a.titel, b.titel));
          const imKapitel = new Set(fach?.kapitel.flatMap((k) => k.themen) ?? []);
          const nachId = new Map(liste.map((t) => [t.id, t]));
          const gruppen: [string, Zeile[], string | null][] = fach?.kapitel.length
            ? [
                ...fach.kapitel.map((k) => [`${k.nr}. ${k.titel}`, k.themen.map((x) => nachId.get(x)!).filter(Boolean), `/lernen/fach/${fach.id}/${k.nr}`] as [string, Zeile[], string]),
                ["Weitere Themen", vorlesungen.filter((t) => !imKapitel.has(t.id)).sort((a, b) => natSort(a.titel, b.titel)), null],
                ["Übungsblätter", blaetter, null],
                ["Altklausuren", klausuren, null],
              ]
            : [
                ["Vorlesungen & Übungen", vorlesungen.sort((a, b) => natSort(a.titel, b.titel)), null],
                ["Übungsblätter", blaetter, null],
                ["Altklausuren", klausuren, null],
              ];
          return (
            <details key={kurs} open={i === 0 && !istErl} className={`karte group !p-0 overflow-hidden ${istErl ? "bg-zinc-50/80 dark:bg-zinc-900/60" : ""}`}>
              <summary className={`flex cursor-pointer list-none items-center gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden ${istErl ? "opacity-60 grayscale" : ""}`}>
                <Ring wert={p} farbe={farbe} groesse={46} dicke={5}>
                  <span className="text-[11px]">{p}%</span>
                </Ring>
                <div className="min-w-0 flex-1">
                  <h2 className="flex flex-wrap items-center gap-x-2 font-semibold leading-snug" title={kurs}>
                    {kurz(kurs)}
                    {istErl && <span className="chip !py-0 text-[11px]">Erledigt</span>}
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    {summe.n ? `${summe.s} von ${summe.n} Fragen sitzen` : `${fertig.length} Themen bereit`}
                    {blaetter.length ? ` · ${blaetter.length} Übungsblätter` : ""}
                    {klausuren.length ? ` · ${klausuren.length} Altklausuren` : ""}
                  </p>
                </div>
                {!istErl && liste[0]?.klausur_am && (
                  <span className="hidden text-sm text-zinc-500 sm:block" title={`Klausur ${fmtDatum(new Date(liste[0].klausur_am))}`}>
                    Klausur in <b className="text-zinc-800 dark:text-zinc-200">{Math.max(0, Math.ceil((new Date(liste[0].klausur_am).getTime() - Date.now()) / 86_400_000))}</b> Tagen
                  </span>
                )}
                <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-zinc-400 transition-transform group-open:rotate-180" aria-hidden>
                  <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </summary>
              <div className="border-t border-zinc-100 px-4 pb-3 sm:px-5 dark:border-zinc-800">
                {fertig.length > 0 && (
                  <div className="flex flex-wrap gap-2 py-3">
                    {fach && (
                      <Link href={`/lernen/fach/${fach.id}`} className="knopf !py-1.5">
                        📖 Zusammenfassung{fach.kapitel.length ? ` (${fach.kapitel.length} Kapitel)` : ""}
                      </Link>
                    )}
                    <Link href={`/lernen/wiederholen?neu=1&kurs=${kid}`} className={`${fach ? "knopf-2" : "knopf"} !py-1.5`}>
                      Kurs üben
                    </Link>
                    {fach && (
                      <Link href={`/lernen/karteikarten?fach=${fach.id}`} className="knopf-2 !py-1.5">
                        🗂️ Karteikarten
                      </Link>
                    )}
                    {echte.map((e) => (
                      <span key={e.id} className="contents">
                        {e.eintragen && (
                          <Link href={e.eintragen} className="knopf !py-1.5">
                            Meine Klausur auswerten
                          </Link>
                        )}
                        <Link href={`/lernen/kalibrierung?klausur=${e.id}`} className="knopf-2 !py-1.5">
                          Vorbereitung vs. Klausur
                        </Link>
                      </span>
                    ))}
                    <Link href={`/lernen/probeklausur?kurs=${kid}`} className="knopf-2 !py-1.5">
                      Probeklausur
                    </Link>
                    <Link href={`/lernen/simulation?kurs=${kid}`} className="knopf-2 !py-1.5">
                      📝 Prüfungs-Simulation
                    </Link>
                    {fach && (
                      <Link href={`/lernen/mindmap?kurs=${fach.id}`} className="knopf-2 !py-1.5">
                        🧠 Mindmap
                      </Link>
                    )}
                    {fach && hatFormeln(fach.name) && (
                      <>
                        <Link href={`/lernen/formeln?kurs=${fach.id}`} className="knopf-2 !py-1.5">
                          ∑ Formelsammlung
                        </Link>
                        <Link href={`/lernen/rechnen?kurs=${fach.id}`} className="knopf-2 !py-1.5">
                          🧮 Rechentrainer
                        </Link>
                      </>
                    )}
                    {klausuren.some((t) => t.status === "fertig") && (
                      <Link href={`/lernen/altklausuren?kurs=${kid}`} className="knopf-2 !py-1.5">
                        Altklausuren üben
                      </Link>
                    )}
                    {blaetter.some((t) => t.status === "fertig") && (
                      <Link href={`/lernen/altklausuren?kurs=${kid}&art=uebung`} className="knopf-2 !py-1.5">
                        Übungsblätter üben
                      </Link>
                    )}
                    <Link href={`/lernen/kurs/${kid}/druck`} className="knopf-2 !py-1.5">
                      Lernzettel (PDF)
                    </Link>
                  </div>
                )}
                <form action={fachSchalten} className="mb-2 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                  <input type="hidden" name="kurs_id" value={kid} />
                  <span className="flex-1">
                    {istErl
                      ? erl?.grund === "manuell"
                        ? "Von dir als erledigt markiert."
                        : `Erledigt${erl?.datum ? `: Klausur am ${fmtDatum(new Date(erl.datum))} geschrieben` : ""}. Taucht nicht mehr in Wiederholen, Lernplan und Prognose auf.`
                      : erl?.grund === "manuell"
                        ? "Von dir wieder aktiviert (z. B. für eine Nachklausur)."
                        : "Wird nach der Klausur automatisch als erledigt markiert."}
                  </span>
                  {erl?.grund === "manuell" && (
                    <button name="wert" value="auto" className="underline-offset-2 hover:underline">
                      Automatisch
                    </button>
                  )}
                  <button name="wert" value={istErl ? "aktiv" : "erledigt"} className="knopf-2 !px-2.5 !py-1 !text-xs">
                    {istErl ? "Wieder aktivieren" : "Als erledigt markieren"}
                  </button>
                </form>
                {altOffen.get(kid) && !mitglied ? (
                  <form action={altklausurenEinreihen} className="mb-2 flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                    <input type="hidden" name="kurs_id" value={kid} />
                    <span className="flex-1">{altOffen.get(kid)} Altklausuren gefunden. Claude kann sie als Übungsaufgaben mit Lösung aufbereiten.</span>
                    <button className="knopf !py-1">Aufbereiten</button>
                  </form>
                ) : null}
                {gruppen
                  .filter(([, l]) => l.length)
                  .map(([gruppe, l, link], _i, alle) => (
                    <div key={gruppe}>
                      {alle.length > 1 &&
                        (link ? (
                          <Link href={link} className="abschnitt block pb-1 pt-3 hover:text-accent-600 dark:hover:text-accent-400">{gruppe} ›</Link>
                        ) : (
                          <p className="abschnitt pb-1 pt-3">{gruppe}</p>
                        ))}
                      <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                        {l
                          .map((t) => {
                            const q = stand[t.id];
                            const tp = q?.n ? Math.round((q.sitzt / q.n) * 100) : 0;
                            const schwachT = q ? q.geuebt - q.sitzt : 0;
                            const punkt = !q?.geuebt
                              ? ["bg-zinc-300 dark:bg-zinc-600", "noch nicht geübt"]
                              : schwachT > q.sitzt
                                ? ["bg-red-500", `${schwachT} Fragen noch schwach`]
                                : tp >= 80
                                  ? ["bg-emerald-500", "sitzt"]
                                  : ["bg-amber-400", "in Arbeit"];
                            return (
                              <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                                {t.status === "fertig" && <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${punkt[0]}`} title={punkt[1]} aria-label={punkt[1]} />}
                                <Link href={`/lernen/${t.id}`} className="min-w-0 flex-1 truncate hover:text-accent-600 dark:hover:text-accent-400" title={t.titel}>
                                  <span className="font-medium">{kurz(sehrKurzTitel(t.titel))}</span>
                                  {kurzTitel(t.titel) !== sehrKurzTitel(t.titel) && (
                                    <span className="text-sm text-zinc-500"> · {kurzTitel(t.titel).slice(sehrKurzTitel(t.titel).length).replace(/^\s*[-–]\s*/, "")}</span>
                                  )}
                                </Link>
                                {t.status === "fertig" && q && (
                                  <span className="balken h-1.5 w-16 shrink-0 sm:w-24" title={`${q.sitzt} von ${q.n} Fragen sitzen`}>
                                    <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${tp}%`, background: farbe }} />
                                  </span>
                                )}
                                {t.status !== "fertig" && (
                                  <span
                                    className={`chip ${
                                      t.status === "fehler"
                                        ? "!bg-red-100 !text-red-700 dark:!bg-red-500/15 dark:!text-red-300"
                                        : t.status === "laeuft"
                                          ? "!bg-accent-100 !text-accent-700 dark:!bg-accent-500/15 dark:!text-accent-300"
                                          : ""
                                    }`}
                                    title={t.fehler ?? undefined}
                                  >
                                    {t.sofort && t.status === "wartet" ? "vorgezogen" : STATUS_TEXT[t.status]}
                                  </span>
                                )}
                                {t.status === "wartet" && !t.sofort && !mitglied && (
                                  <form action={sofortBearbeiten}>
                                    <input type="hidden" name="id" value={t.id} />
                                    <button className="text-xs font-medium text-accent-600 hover:underline dark:text-accent-400">als Nächstes</button>
                                  </form>
                                )}
                                {t.status === "fehler" && !mitglied && (
                                  <form action={nochmal}>
                                    <input type="hidden" name="id" value={t.id} />
                                    <button className="text-xs font-medium text-accent-600 hover:underline dark:text-accent-400">nochmal versuchen</button>
                                  </form>
                                )}
                              </li>
                            );
                          })}
                      </ul>
                    </div>
                  ))}
              </div>
            </details>
          );
        })}
      </main>
    </>
  );
}
