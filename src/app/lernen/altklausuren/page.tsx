import Link from "next/link";
import { EinfachDropdown } from "@/components/Auswahl";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Abfrage, type Karte } from "@/components/Abfrage";
import { requireUser } from "@/lib/supabase/server";
import { anzeigeName, kurzTitel, type KatalogFrage } from "@/lib/lernen";
import { kartenHtml } from "@/lib/karten";
import { kurz, kursFarbe } from "@/lib/farben";
import { istMitglied } from "@/lib/allowed";
import { haeufigkeitsAnteil, istUebungsTitel } from "@/lib/altklausur";
import { festeKarten, festesFach } from "@/lib/festeKlausuren";
import { echteKlausurenFuer, echteVersion } from "@/lib/echteKlausuren";

/** Auswahl-Wert der echten Klausur 2026 des Fachs (GVWL 12.12., Analysis 17.12.; steht im Code, nicht in der Datenbank) */
const ECHT = "echt-2026";

export const dynamic = "force-dynamic";

/**
 * Altklausur-Trainer: alle Aufgaben aus Altklausuren eines Kurses, filterbar nach Vorlesung, mit Lösung und "Wo steht das?".
 * Mit ?art=uebung dasselbe für die Übungsblätter.
 */
export default async function Altklausuren({ searchParams }: { searchParams: Promise<{ kurs?: string; v?: string; termin?: string; art?: string }> }) {
  const { kurs, v, termin, art } = await searchParams;
  const uebung = art === "uebung";
  const wort = uebung ? "Übungsblätter" : "Altklausuren";
  if (!kurs) notFound();
  const { supabase, user } = await requireUser();
  const [{ data: k }, { data: alt }] = await Promise.all([
    supabase.from("courses").select("id, name").eq("id", kurs).maybeSingle(),
    supabase.from("lernthemen").select("id, titel, status, katalog, klausur_am").eq("course_id", kurs).eq("art", "altklausur"),
  ]);
  if (!k) notFound();
  const passend = (alt ?? []).filter((t) => istUebungsTitel(t.titel) === uebung);
  // selbst geschriebene Klausur (und ihre andere Version) nach oben und als solche beschriftet
  const wessen = istMitglied(user) ? "Toms" : "deine";
  const version = (titel: string) => (uebung ? null : echteVersion(k.name, titel, wessen));
  const rang = (titel: string) => version(titel)?.rang ?? 2;
  const fertig = passend
    .filter((t) => t.status === "fertig")
    .sort((a, b) => rang(a.titel) - rang(b.titel) || (uebung ? a.titel.localeCompare(b.titel, "de", { numeric: true }) : b.titel.localeCompare(a.titel, "de", { numeric: true })));
  const offen = passend.length - fertig.length;

  // Titel der zugeordneten Vorlesungen
  const ids = [...new Set(fertig.flatMap((t) => ((t.katalog ?? []) as KatalogFrage[]).map((f) => f.stelle_thema).filter(Boolean)))] as string[];
  const { data: vl } = ids.length ? await supabase.from("lernthemen").select("id, titel").in("id", ids) : { data: [] };
  const vlTitel = new Map((vl ?? []).map((x) => [x.id, x.titel]));

  const alle: Karte[] = fertig.flatMap((t) =>
    ((t.katalog ?? []) as KatalogFrage[]).map((f, nr) => ({
      ...f,
      themaId: t.id,
      nr,
      thema: f.stelle_thema ? vlTitel.get(f.stelle_thema) : undefined,
      quelle: version(t.titel) ? `${version(t.titel)!.text}, Aufgabe ${nr + 1}` : f.quelle ?? t.titel.replace(/^Altklausur\s*/, ""),
      stelleThemaId: f.stelle_thema,
      kursId: kurs,
    })),
  );
  // Die echte Klausur 2026 steht im Code (wie die Probeklausuren) und zählt wie normale Fragen;
  // ist sie schon als Altklausur aufbereitet (Analysis), kommt sie hier nicht doppelt
  const fest = festesFach(k.name);
  const echte = uebung ? undefined : echteKlausurenFuer(k.name).find((e) => e.festNr && !fertig.some((t) => e.imMaterial?.test(t.titel.trim())));
  const echt: Karte[] = fest && echte?.festNr
    ? festeKarten(fest, echte.festNr, kurs).map((x) => ({ ...x, quelle: `${echte.titel}, ${x.quelle}` }))
    : [];
  // Wie oft kam welche Vorlesung dran?
  const haeufig = new Map<string, number>();
  for (const t of fertig)
    for (const f of (t.katalog ?? []) as KatalogFrage[])
      if (f.stelle_thema && haeufigkeitsAnteil(f) > 0) haeufig.set(f.stelle_thema, (haeufig.get(f.stelle_thema) ?? 0) + haeufigkeitsAnteil(f));
  const rangliste = [...haeufig].map(([id, n]) => [id, Math.round(n)] as const).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const max = rangliste[0]?.[1] ?? 1;
  const karten =
    termin === ECHT ? (v ? [] : echt) : [...(termin ? [] : v ? [] : echt), ...alle.filter((x) => (!v || x.stelleThemaId === v) && (!termin || x.themaId === termin))];
  const farbe = kursFarbe(anzeigeName(k.name));
  // Vorlesungen, zu denen es Aufgaben gibt (für das Menü), sortiert wie in der App
  const jeVl = new Map<string, number>();
  for (const x of alle) if (x.stelleThemaId && (!termin || x.themaId === termin)) jeVl.set(x.stelleThemaId, (jeVl.get(x.stelleThemaId) ?? 0) + 1);
  // so viele Aufgaben bringt „Alle Vorlesungen“ bei der gewählten Klausur
  const ohneVl = termin === ECHT ? echt.length : termin ? alle.filter((x) => x.themaId === termin).length : alle.length + echt.length;
  const vlListe = [...jeVl].sort((a, b) => (vlTitel.get(a[0]) ?? "").localeCompare(vlTitel.get(b[0]) ?? "", "de", { numeric: true }));
  const link = (p: Record<string, string | undefined>) => {
    const q = new URLSearchParams({ kurs, ...(uebung ? { art: "uebung" } : {}), ...Object.fromEntries(Object.entries(p).filter(([, x]) => x)) } as Record<string, string>);
    return `/lernen/altklausuren?${q}`;
  };

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-zinc-500">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: farbe }} aria-hidden />
            {kurz(anzeigeName(k.name))}
          </p>
          <h1 className="seitentitel">{wort} üben</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {alle.length + echt.length} {uebung ? "Aufgaben" : "echte Aufgaben"} aus {fertig.length + (echt.length ? 1 : 0)} {uebung ? "Übungsblättern" : "Altklausuren"}
            {offen ? ` · ${offen} weitere werden gerade aufbereitet` : ""}. Unter jeder Aufgabe zeigt „Wo steht das?“ die passende Stelle aus der Vorlesung.
            {uebung ? " Zu diesen Blättern gibt es keine offizielle Musterlösung: Die Lösungswege hat Claude erstellt." : ""}
          </p>
        </div>

        {rangliste.length > 0 && (
          <details className="karte group" open={!v && !termin}>
            <summary className="flex cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
              {uebung ? "Welche Vorlesung wird wie oft geübt?" : "Was kommt am häufigsten dran?"}
              <svg viewBox="0 0 20 20" className="h-5 w-5 text-zinc-400 transition-transform group-open:rotate-180" aria-hidden>
                <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </summary>
            <ul className="mt-3 flex flex-col gap-1.5 text-sm">
              {rangliste.map(([id, n]) => (
                <li key={id}>
                  <Link href={link({ v: id })} className={`grid grid-cols-[1fr_auto] items-center gap-x-3 rounded-lg px-2 py-1 hover:bg-zinc-50 dark:hover:bg-zinc-800 ${v === id ? "bg-accent-50 dark:bg-accent-500/10" : ""}`}>
                    <span className="truncate">{vlTitel.get(id) ?? "?"}</span>
                    <span className="tabular-nums text-zinc-500">{n}×</span>
                    <span className="balken col-span-2 mt-1 h-1.5">
                      <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(n / max) * 100}%`, background: farbe }} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}

        <div className="flex flex-wrap items-center gap-2 text-sm">
          {vlListe.length > 1 && (
            <EinfachDropdown
              name="Vorlesung"
              wert={v ?? ""}
              standard=""
              optionen={[
                { wert: "", text: "Alle Vorlesungen", anzahl: ohneVl, href: link({ termin }) },
                ...vlListe.map(([id, n]) => ({ wert: id, text: vlTitel.get(id) ?? "?", kurz: kurzTitel(vlTitel.get(id) ?? "?"), anzahl: n, href: link({ v: id, termin }) })),
              ]}
              breite={420}
            />
          )}
          {fertig.length + (echt.length ? 1 : 0) > 1 && (
            <EinfachDropdown
              name={uebung ? "Blatt" : "Klausur"}
              wert={termin ?? ""}
              standard=""
              optionen={[
                { wert: "", text: uebung ? "Alle Blätter gemischt" : "Alle Klausuren gemischt", href: link({ v }) },
                ...(echt.length ? [{ wert: ECHT, text: `${echte?.titel} (${echte?.eintragen ? "deine Klausur" : "Ersttermin"})`, href: link({ termin: ECHT }) }] : []),
                ...fertig.map((t) => ({ wert: t.id, text: version(t.titel)?.text ?? t.titel, href: link({ v, termin: t.id }) })),
              ]}
              breite={420}
            />
          )}
          {(v || termin) && (
            <Link href={link({})} className="tippflaeche rounded-lg px-1.5 py-1 font-medium text-accent-700 hover:bg-accent-50 dark:text-accent-300 dark:hover:bg-accent-500/15">
              Zurücksetzen
            </Link>
          )}
        </div>

        {karten.length ? (
          <Abfrage key={`${v}-${termin}`} kursId={kurs} karten={kartenHtml(karten)} fest={termin === ECHT} />
        ) : (
          <div className="karte text-sm text-zinc-500">
            {offen ? `Die ${wort} werden gerade vom Lernlauf aufbereitet. Schau in ein paar Minuten wieder rein.` : `Noch keine ${wort} eingereiht.`}
          </div>
        )}
      </main>
    </>
  );
}
