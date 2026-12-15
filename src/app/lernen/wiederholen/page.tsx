import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Abfrage, type Karte } from "@/components/Abfrage";
import { KursUeben, type KursUebenDaten } from "@/components/KursUeben";
import { requireUser } from "@/lib/supabase/server";
import { anzeigeName, kurzTitel, type KatalogFrage } from "@/lib/lernen";
import { ladeWiederholen, sitzung } from "@/lib/wiederholen";
import { kartenHtml } from "@/lib/karten";
import { besitzerVon } from "@/lib/allowed";
import { START_FAUSTREGELN } from "@/lib/kalibrierung";
import { ladeKalibrierungsStand, themenGewichte } from "@/lib/kalibrierungDaten";
import { faecherBauen, fachVon } from "@/lib/gliederung";
import { OHNE, kursFragen, leereAuswahl, runde, schluessel, schwaechenAuswahl, vorlesungsNummer } from "@/lib/kursUeben";
import { natSort } from "@/lib/material";
import { kurz } from "@/lib/farben";

export const dynamic = "force-dynamic";

type Thema = { id: string; titel: string; art?: string | null; course_id: string; katalog?: unknown[] | null };

const karteAus = (t: Thema, nr: number): Karte => {
  const f = (t.katalog as KatalogFrage[])[nr];
  return { ...f, themaId: t.id, nr, thema: kurzTitel(t.titel), kursId: t.course_id, stelleThemaId: f.stelle_thema };
};

export default async function Wiederholen({ searchParams }: { searchParams: Promise<{ neu?: string; kurs?: string; schwach?: string }> }) {
  const { neu, kurs, schwach } = await searchParams;
  if (kurs) return <KursSeite kurs={kurs} schwach={schwach === "1"} />;
  const { supabase, user } = await requireUser();
  const datenId = besitzerVon(user) ?? user?.id ?? "";
  const [{ themen, status }, { data: kursListe }, stand] = await Promise.all([
    ladeWiederholen(supabase, undefined, undefined, true),
    supabase.from("courses").select("id, name"),
    neu === "1" && datenId ? ladeKalibrierungsStand(datenId).catch(() => null) : Promise.resolve(null),
  ]);
  // neue Fragen: klausurnahe Themen zuerst (Kalibrierung aus echten Klausuren, sonst Faustregeln)
  const gewicht = themenGewichte(
    themen,
    new Map(((kursListe ?? []) as { id: string; name: string }[]).map((k) => [k.id, k.name])),
    stand ?? { regeln: START_FAUSTREGELN, jeKlausur: [] },
  );
  const nachId = new Map(themen.map((t) => [t.id, t]));
  // „Schwächen üben“: alle Fragen, die zuletzt nicht (ganz) gewusst wurden, egal ob schon fällig
  const auswahl =
    schwach === "1"
      ? status.filter((s) => !s.neu && s.serie === 0).sort((a, b) => a.klausur - b.klausur).slice(0, 40)
      : sitzung(status, neu === "1", 40, gewicht);
  const karten: Karte[] = auswahl.map((s) => karteAus(nachId.get(s.thema_id)!, s.nr));
  const faellig = status.filter((s) => s.faellig).length;
  const neue = status.filter((s) => s.neu).length;
  // in der Sitzung stehen die Karten in fester Reihenfolge (fällig nach Klausurnähe), Mischen ist trotzdem möglich

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <h1 className="seitentitel">{schwach === "1" ? "Schwächen üben" : neu === "1" ? "Wiederholen + neue Fragen" : "Heute wiederholen"}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="chip">{faellig} fällig</span>
          <span className="chip">{neue} noch nie geübt</span>
          <details className="w-full text-zinc-500">
            <summary className="cursor-pointer text-xs">Wie funktioniert das?</summary>
            <p className="mt-1 text-xs">Nicht gewusst kommt heute nochmal, teilweise morgen, gewusst nach 1, 3, 7, 14 Tagen (vor der Klausur kürzer).</p>
          </details>
        </div>
        {karten.length ? (
          <Abfrage
            karten={kartenHtml(karten)}
            ende={
              <div className="flex flex-wrap gap-2">
                <a href={`/lernen/wiederholen?neu=${neu ?? ""}`} className="knopf !py-1.5">
                  Weiter (neu laden)
                </a>
                {neu !== "1" && neue > 0 && (
                  <a href={`/lernen/wiederholen?neu=1`} className="knopf-2 !py-1.5">
                    Neue Fragen lernen ({neue})
                  </a>
                )}
              </div>
            }
          />
        ) : (
          <div className="karte flex flex-col items-start gap-2">
            <p className="font-medium">Heute ist nichts fällig. 🎉</p>
            {neue > 0 ? (
              <a href={`/lernen/wiederholen?neu=1`} className="knopf">
                {neue} neue Fragen lernen
              </a>
            ) : (
              <p className="text-sm text-zinc-500">Sobald Themen fertig sind, erscheinen ihre Fragen hier.</p>
            )}
          </div>
        )}
      </main>
    </>
  );
}

/**
 * „Kurs üben“ / „Fach üben“ (Wunsch Tom 15.12.2026): alle Fragen des Fachs (Vorlesung + Übung + Altklausuren + CoTutor),
 * Auswahl oben über Dropdowns, direkt darunter die erste Frage. Inhalte kommen paketweise (src/app/lernen/wiederholen/actions.ts).
 */
async function KursSeite({ kurs, schwach }: { kurs: string; schwach: boolean }) {
  const { supabase, user } = await requireUser();
  const datenId = besitzerVon(user) ?? user?.id ?? "";
  // Kurse mit Gliederung (ohne Spalte: ohne Kapitel)
  const kurseMit = await supabase.from("courses").select("id, name, gliederung");
  const kurse = ((kurseMit.error ? (await supabase.from("courses").select("id, name")).data : kurseMit.data) ?? []) as { id: string; name: string; gliederung?: unknown }[];
  const kursNamen = new Map(kurse.map((k) => [k.id, k.name]));
  const name = anzeigeName(kursNamen.get(kurs) ?? "");
  // Fach = alle Kurse mit gleichem Anzeigenamen (z. B. Vorlesung + Übung)
  const kursIds = name ? kurse.filter((k) => anzeigeName(k.name) === name).map((k) => k.id) : [kurs];
  const [{ themen, status }, stand] = await Promise.all([
    ladeWiederholen(supabase, kursIds, undefined, true),
    datenId ? ladeKalibrierungsStand(datenId).catch(() => null) : Promise.resolve(null),
  ]);
  const gewicht = themenGewichte(themen, kursNamen, stand ?? { regeln: START_FAUSTREGELN, jeKlausur: [] });
  const fach = fachVon(
    faecherBauen(
      kurse.filter((k) => kursIds.includes(k.id)),
      themen.filter((t) => t.art !== "altklausur"),
    ),
    kurs,
  );

  // Vorlesungen als Index (spart Daten zum Browser), Titel wie in der App üblich
  const vlThemen = [...(fach?.kapitel.flatMap((k) => k.liste) ?? []), ...(fach?.rest ?? [])];
  vlThemen.sort((a, b) => natSort(a.titel, b.titel));
  const vlIndex = new Map(vlThemen.map((t, i) => [t.id, String(i)]));
  const fragen = kursFragen(themen, status, { kursNamen, gewicht }).map((f) => {
    const v = f.v === OHNE ? OHNE : (vlIndex.get(f.v) ?? OHNE);
    return { ...f, v };
  });
  const vorwahl = schwach ? schwaechenAuswahl() : leereAuswahl();
  const erste = runde(fragen, vorwahl, true);
  const idx = new Map(fragen.map((f, i) => [f, i]));
  const startKarten = erste.slice(0, 20).map((f) => karteAus(themen[f.t], f.nr));
  const html = kartenHtml(startKarten);
  const daten: KursUebenDaten = {
    themen: themen.map((t) => t.id),
    vorlesungen: vlThemen.map((t) => ({ titel: t.titel, kurz: vorlesungsNummer(t.titel) ?? (t.titel.length > 24 ? t.titel.slice(0, 22) + " …" : t.titel) })),
    kapitel: (fach?.hatGliederung ? fach.kapitel : []).map((k) => ({ nr: k.nr, titel: k.titel, themen: k.themen.map((id) => vlIndex.get(id)).filter(Boolean) as string[] })),
    fragen,
    start: {
      reihenfolge: erste.map((f) => idx.get(f)!),
      karten: Object.fromEntries(erste.slice(0, 20).map((f, i) => [schluessel(themen[f.t].id, f.nr), html[i]])),
    },
  };
  const titel = schwach ? "Schwächen üben" : fach?.kursIds.length && fach.kursIds.length > 1 ? "Fach üben" : "Kurs üben";

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href={fach ? `/lernen/fach/${fach.id}` : "/lernen"} className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
          ← {fach ? kurz(fach.name) : "Lernen"}
        </Link>
        <div>
          <h1 className="seitentitel">
            {titel}
            {name && <span className="text-zinc-400 dark:text-zinc-500">: {kurz(name)}</span>}
          </h1>
          <details className="mt-1 text-xs text-zinc-500">
            <summary className="cursor-pointer">Wie funktioniert das?</summary>
            <p className="mt-1">
              Oben wählst du, welche Fragen dabei sind: in einem Menü „oder“, zwischen den Menüs „und“. Fällige Fragen kommen zuerst, dann neue (klausurnahe zuerst), dann der
              Rest. Nicht gewusst kommt heute nochmal, teilweise morgen, gewusst nach 1, 3, 7, 14 Tagen (vor der Klausur kürzer).
            </p>
          </details>
        </div>
        <KursUeben key={`${kurs}:${schwach ? 1 : 0}`} daten={daten} schwach={schwach} kursId={kurs} />
      </main>
    </>
  );
}
