import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Fehler } from "@/components/TerminListe";
import { EintragListe, KalenderLegende, Tagesliste, zuEintraege } from "@/components/Kalender";
import { NichtVergessen } from "@/components/NichtVergessen";
import { anstehend } from "@/lib/erinnerungen";
import { LerntoolKacheln, type LinkEintrag } from "@/components/LinkListe";
import { istKlausur } from "@/lib/ical";
import { ladeTermine } from "@/lib/daten";
import { requireUser } from "@/lib/supabase/server";
import { vorname } from "@/lib/allowed";
import { Willkommen } from "@/components/Willkommen";
import { Neuigkeiten } from "@/components/Neuigkeiten";
import { ungesehen } from "@/lib/neuigkeiten";
import { WiederholenKarte } from "@/components/WiederholenKarte";
import { KlausurHero, KlausurListe, type KlausurStand } from "@/components/KlausurUebersicht";
import { besitzerVon } from "@/lib/allowed";
import { kalibrierteBereitschaft } from "@/lib/kalibrierung";
import { ladeKalibrierungsStand, regelnFuerKurs } from "@/lib/kalibrierungDaten";
import { anzeigeName, klausurFuer } from "@/lib/lernen";
import { ladeWiederholen } from "@/lib/wiederholen";
import { ladeLernplan } from "@/lib/lernplan";
import { prognose, proTag, serie } from "@/lib/fortschritt";
import { fmtTag, plusTage, tagKey, tagStart, wochenStart } from "@/lib/zeit";

export const dynamic = "force-dynamic";

import { PartnerLernt } from "@/components/LernHinweise";
import { ladeMitglieder } from "@/lib/gruppeDaten";

export default async function Start() {
  const { supabase, user } = await requireUser();
  const heute = tagKey(new Date());
  const montag = wochenStart();
  const von = tagStart(heute);
  const bisWoche = tagStart(plusTage(montag, 7));
  const bisKlausur = tagStart(plusTage(heute, 180));
  // Alles Unabhängige parallel laden (jede Abfrage ist ein Netzwerk-Roundtrip)
  const seit = new Date(Date.now() - 45 * 86_400_000).toISOString();
  const [
    { termine, fehler, anzahlQuellen },
    { data: lk },
    { data: kn },
    { status: wiederholen, themen: fertigeThemen, antworten, infos },
    { data: lt },
    { data: noten },
    { data: letzte },
    { data: einst },
    { data: lz },
    neu,
    { data: kartenZeiten },
  ] = await Promise.all([
    ladeTermine(supabase, von, bisKlausur),
    // Lerntools (z. B. CoTutor), Tests und Übungen, die der Sync gefunden hat
    supabase
      .from("links")
      .select("id, course_id, url, titel, kategorie, wichtig, gesehen, ausgeblendet, fundstelle, quelle")
      .eq("wichtig", true)
      .eq("ausgeblendet", false),
    supabase.from("courses").select("id, name"),
    ladeWiederholen(supabase),
    supabase.from("lernthemen").select("course_id, status"),
    supabase.from("pruefungen").select("nummer, titel, note, ects, status, freigabe").not("note", "is", null),
    // für Tagesziel und Serie: alle Antworten der letzten Wochen (nur Zeitpunkte)
    supabase.from("antworten").select("created_at").gte("created_at", seit).limit(20000),
    supabase.from("user_settings").select("tagesziel, hilfe_gesehen").maybeSingle(),
    supabase.from("lernzeit").select("tag, course_id, sekunden"),
    // „Was ist neu“: eigene Abfrage, damit ein Fehler (z. B. Spalte fehlt) nichts anderes stört
    supabase.from("user_settings").select("neuigkeiten_gesehen").maybeSingle(),
    // Karteikarten zählen fürs Tagesziel mit (ohne Tabelle einfach leer)
    supabase.from("karten_antworten").select("created_at").gte("created_at", seit).limit(20000),
  ]);
  const tagesziel = (einst as { tagesziel?: number } | null)?.tagesziel ?? 30;
  // Willkommens-Tour beim ersten Öffnen (z. B. neuer Account)
  const tourZeigen = !(einst as { hilfe_gesehen?: boolean } | null)?.hilfe_gesehen;
  // Nach einem Update einmal „Was ist neu“ zeigen (nicht gleichzeitig mit der Tour)
  const neuigkeiten = tourZeigen || neu.error ? [] : ungesehen((neu.data as { neuigkeiten_gesehen?: string | null } | null)?.neuigkeiten_gesehen);
  const tage = proTag([...(letzte ?? []), ...(kartenZeiten ?? [])].map((a) => a.created_at));
  const lernzeitHeute = (lz ?? []).filter((x) => x.tag === heute).reduce((s, x) => s + x.sekunden, 0);
  const lerntools: LinkEintrag[] = lk ?? [];
  const kursNamen = Object.fromEntries((kn ?? []).map((k) => [k.id, anzeigeName(k.name)]));
  const neuTools = lerntools.filter((l) => !l.gesehen).length;

  // Erfahrung aus echten Klausuren (zwischengespeichert, kostet kaum Zeit)
  const kalStand = user ? await ladeKalibrierungsStand(besitzerVon(user) ?? user.id).catch(() => null) : null;
  const plan = await ladeLernplan(supabase, termine, undefined, new Date(), wiederholen).catch(() => []);
  // gleiche Darstellung wie im Kalender (Vorlesung, Lernblock, Klausur, Frist)
  const eintraege = zuEintraege([...termine.filter((t) => t.start < bisWoche), ...plan.filter((t) => t.start < bisWoche)]);
  const heuteListe = eintraege.filter((e) => e.tag === heute);
  const restTage: string[] = [];
  for (let d = plusTage(heute, 1); tagStart(d) < bisWoche; d = plusTage(d, 1)) restTage.push(d);
  const erinnerungen = anstehend(termine);
  // nur Klausuren, die noch nicht vorbei sind (geschriebene Fächer gelten als erledigt)
  const klausuren = termine.filter((t) => istKlausur(t) && t.ende.getTime() > Date.now());
  // Lernstand je Klausur: passende Kurse (Vorlesung + Übungsgruppe) über den Namen finden
  const themaKurs = new Map(fertigeThemen.map((t) => [t.id, t.course_id]));
  const klausurStand: KlausurStand[] = klausuren.slice(0, 7).map((k) => {
    const ids = new Set((kn ?? []).filter((c) => klausurFuer(c.name, [k])).map((c) => c.id));
    const themen = (lt ?? []).filter((t) => ids.has(t.course_id));
    const fragen = wiederholen.filter((x) => ids.has(themaKurs.get(x.thema_id) ?? ""));
    const proKurs = new Map<string, number>();
    themen.forEach((t) => proKurs.set(t.course_id, (proKurs.get(t.course_id) ?? 0) + 1));
    const kursId = [...proKurs.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    return {
      klausur: { ...k, titel: anzeigeName(k.titel) },
      kursId,
      themenGesamt: themen.length,
      themenFertig: themen.filter((t) => t.status === "fertig").length,
      fragen: fragen.length,
      sitzt: fragen.filter((x) => x.serie >= 1).length,
      prognose: prognose(
        infos.filter((t) => ids.has(themaKurs.get(t.id) ?? "")),
        antworten.filter((a) => ids.has(themaKurs.get(a.thema_id) ?? "")),
        k.start,
      ),
      lernzeit: (lz ?? []).filter((x) => ids.has(x.course_id)).reduce((s, x) => s + x.sekunden, 0),
    };
  });
  for (const st of klausurStand) {
    const regeln = kalStand ? regelnFuerKurs(kalStand, st.klausur.titel) : null;
    if (regeln && regeln.basis > 0 && st.prognose)
      st.kalibriert = { prozent: kalibrierteBereitschaft(st.prognose.erwartet, regeln), abdeckung: regeln.abdeckung, basis: regeln.basis };
  }
  const schnitt = (noten ?? []).find((n) => /-K$/.test(n.nummer));
  const einzelnoten = (noten ?? []).filter((n) => /-P$/.test(n.nummer));

  const stunde = Number(new Intl.DateTimeFormat("de-DE", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Berlin" }).format(new Date()));
  const gruss = stunde < 5 ? "Gute Nacht" : stunde < 11 ? "Guten Morgen" : stunde < 18 ? "Hallo" : "Guten Abend";
  const [naechste, ...weitere] = klausurStand;

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <header className="mb-1">
          <p className="text-sm font-medium text-zinc-500">{fmtTag(heute)}</p>
          <h1 className="seitentitel">{gruss}, {vorname(user)}</h1>
        </header>
        {user && <LerntGerade ichId={user.id} />}
        <Willkommen zeigen={tourZeigen} />
        <Neuigkeiten eintraege={neuigkeiten} />
        {anzahlQuellen === 0 && (
          <div className="karte">
            Noch keine Kalender verbunden. <Link className="text-accent-600 underline" href="/einstellungen">Jetzt ILIAS- und Portal2-Link eintragen</Link>
          </div>
        )}
        <Fehler fehler={fehler} />
        <NichtVergessen liste={erinnerungen} />
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <KlausurHero s={naechste} />
          </div>
          <WiederholenKarte status={wiederholen} heute={tage.get(heute) ?? 0} ziel={tagesziel} serie={serie(tage, tagesziel, heute)} lernzeit={lernzeitHeute} />
        </div>
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
          <section className="karte lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="abschnitt">Heute</h2>
              <div className="hidden sm:block">
                <KalenderLegende />
              </div>
            </div>
            <div className="mt-2">
              <EintragListe eintraege={heuteListe} leer="Heute steht nichts an." />
            </div>
          </section>
          <section className="karte">
            <h2 className="abschnitt">Weitere Klausuren</h2>
            <KlausurListe liste={weitere} />
          </section>
        </div>
        {lerntools.length > 0 && (
          <section className="karte">
            <h2 className="abschnitt mb-3">
              Lerntools{neuTools > 0 ? ` · ${neuTools} neu` : ""}
            </h2>
            <LerntoolKacheln links={lerntools} kursNamen={kursNamen} />
          </section>
        )}
        {einzelnoten.length > 0 && (
          <section className="karte">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="abschnitt">Noten</h2>
              {schnitt && (
                <span className="text-sm text-zinc-500">
                  Schnitt <b className="text-zinc-900 dark:text-zinc-100">{Number(schnitt.note).toFixed(1).replace(".", ",")}</b> · {Number(schnitt.ects ?? 0)} ECTS
                </span>
              )}
            </div>
            <ul className="mt-2 divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
              {einzelnoten.map((n) => (
                <li key={n.nummer} className="flex justify-between gap-2 py-2">
                  <span className="truncate">{anzeigeName(n.titel)}</span>
                  <span className="shrink-0 tabular-nums">
                    <b>{Number(n.note).toFixed(1).replace(".", ",")}</b>
                    <span className="text-zinc-500"> · {Number(n.ects ?? 0)} ECTS{n.status === "BE" ? " · bestanden" : ""}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="karte">
          <div className="flex items-center justify-between">
            <h2 className="abschnitt">Rest der Woche</h2>
            <Link href="/kalender" className="text-sm font-medium text-accent-600 dark:text-accent-400">Ganzer Kalender →</Link>
          </div>
          {restTage.length ? <Tagesliste tage={restTage} eintraege={eintraege} heute={heute} rahmen={false} /> : <p className="py-2 text-sm text-zinc-500 dark:text-zinc-400">Diese Woche nichts mehr.</p>}
        </section>
      </main>
    </>
  );
}

/** „Fynn lernt gerade …“ (nur wenn es Mitglieder gibt) */
async function LerntGerade({ ichId }: { ichId: string }) {
  const { supabase } = await requireUser();
  const m = await ladeMitglieder(supabase, ichId).catch(() => []);
  if (m.length < 2) return null;
  return <PartnerLernt personen={m.map((x) => ({ id: x.id, name: x.name }))} ichId={ichId} />;
}
