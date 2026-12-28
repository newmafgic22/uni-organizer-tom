import Link from "next/link";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { besitzerVon } from "@/lib/allowed";
import { echteKlausur } from "@/lib/echteKlausuren";
import { kalibrierungAus, ladeFachMaterial, ladeKalibrierungsStand } from "@/lib/kalibrierungDaten";
import { QUELLE_NAME, type AufgabenAbgleich, type Quelle } from "@/lib/kalibrierung";
import { AUSWERT_KLAUSUREN, leseEintrag, werteAus } from "@/lib/klausurAuswertung";
import { ladeWiederholen } from "@/lib/wiederholen";
import { kursFarbe } from "@/lib/farben";

export const dynamic = "force-dynamic";

const pz = (x: number) => `${Math.round(x * 100)}\u00a0%`;
/** „in Übungsblättern“ statt „in Übungsblätter“ */
const IN: Record<Quelle, string> = { altklausur: "Altklausuren", probeklausur: "Probeklausuren", frage: "Fragen zu den Vorlesungen", uebung: "Übungsblättern", karte: "Karteikarten" };
const STUFE: Record<AufgabenAbgleich["stufe"], [string, string]> = {
  sehr: ["Sehr ähnlich geübt", "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300"],
  aehnlich: ["Ähnlich geübt", "bg-sky-50 text-sky-800 dark:bg-sky-500/10 dark:text-sky-300"],
  thema: ["Nur das Thema geübt", "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300"],
  fehlt: ["Nicht geübt", "bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-300"],
};

function Zahl({ wert, text, klein }: { wert: string; text: string; klein?: string }) {
  return (
    <div className="rounded-xl bg-zinc-50 px-3 py-2.5 dark:bg-zinc-800/60">
      <p className="text-2xl font-semibold tabular-nums tracking-tight">{wert}</p>
      <p className="text-xs leading-snug text-zinc-600 dark:text-zinc-300">{text}</p>
      {klein && <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">{klein}</p>}
    </div>
  );
}

/** Bericht „Vorbereitung vs. Klausur“: Wie nah war unser Material an der echten Klausur? */
export default async function Kalibrierung({ searchParams }: { searchParams: Promise<{ klausur?: string }> }) {
  const { klausur: id } = await searchParams;
  const klausur = echteKlausur(id);
  const { supabase, user } = await requireUser();
  const datenId = besitzerVon(user) ?? user?.id ?? "";
  const [{ kurse, themen }, stand, { data: einst }] = await Promise.all([
    ladeFachMaterial(supabase, klausur),
    datenId ? ladeKalibrierungsStand(datenId).catch(() => null) : Promise.resolve(null),
    supabase.from("user_settings").select("notenrechner").eq("user_id", user?.id ?? "").maybeSingle(),
  ]);
  const farbe = kursFarbe(kurse[0]?.name ?? klausur.fach);
  if (!themen.length)
    return (
      <>
        <Nav />
        <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10">
          <h1 className="seitentitel">Vorbereitung vs. Klausur</h1>
          <p className="mt-2 text-sm text-zinc-500">Zu diesem Fach gibt es noch kein aufbereitetes Lernmaterial.</p>
        </main>
      </>
    );
  const k = kalibrierungAus(klausur, kurse, themen);

  // eigenes Ergebnis (falls eingetragen) gegen eigene Probeklausuren/Simulationen vor der Klausur
  const auswertbar = AUSWERT_KLAUSUREN.find((x) => x.id === klausur.id);
  const eintrag = auswertbar ? leseEintrag(auswertbar, einst?.notenrechner) : { a: {} };
  const erg = auswertbar && new Set([...Object.keys(eintrag.a), ...Object.keys(eintrag.s ?? {})]).size >= 10 ? werteAus(auswertbar, eintrag.a, eintrag.s) : null;
  const status = new Map(erg?.aufgaben.map((x) => [x.id, x.status]) ?? []);
  const kursIds = kurse.map((x) => x.id);
  const bis = `${klausur.datum}T23:59:59Z`;
  const [{ data: sims }, wdh] = await Promise.all([
    supabase.from("simulationen").select("punkte, gesamt, created_at").eq("user_id", user?.id ?? "").in("course_id", kursIds).lte("created_at", bis).limit(200),
    ladeWiederholen(supabase, undefined, undefined, false, undefined, false).catch(() => null),
  ]);
  const simListe = ((sims ?? []) as { punkte: number; gesamt: number }[]).filter((s) => Number(s.gesamt) > 0);
  const simSchnitt = simListe.length ? (simListe.reduce((s, x) => s + Number(x.punkte) / Number(x.gesamt), 0) / simListe.length) * 100 : null;
  // wie oft wurde welche Vorlesung geübt? (Fragen, die schon mindestens einmal beantwortet wurden)
  const titelVon = new Map(themen.map((t) => [t.id, t.titel]));
  const geuebt = new Map<string, number>();
  for (const s of wdh?.status ?? []) {
    const t = titelVon.get(s.thema_id);
    if (t && !s.neu) geuebt.set(t, (geuebt.get(t) ?? 0) + 1);
  }

  const unterschaetzt = k.themen.filter((t) => t.echt - t.erwartet >= 0.8);
  const nichtDran = k.themen.filter((t) => t.echt === 0 && t.erwartet >= 0.5);
  const umsonst = k.themen
    .filter((t) => t.echt === 0 && (geuebt.get(t.vorlesung) ?? 0) > 0)
    .map((t) => ({ ...t, geuebt: geuebt.get(t.vorlesung) ?? 0 }))
    .sort((a, b) => b.geuebt - a.geuebt)
    .slice(0, 5);
  const luecken = k.abgleich.filter((x) => x.stufe === "thema" || x.stufe === "fehlt");
  const trotzFalsch = erg ? k.abgleich.filter((x) => status.get(x.id) === "falsch" && (x.stufe === "sehr" || x.stufe === "aehnlich")) : [];
  const maxThema = Math.max(1, ...k.themen.map((t) => Math.max(t.echt, t.erwartet)));
  const regeln = stand?.regeln;
  const quellen = (Object.keys(k.jeQuelle) as Quelle[]).sort((a, b) => (k.jeQuelle[b] ?? 0) - (k.jeQuelle[a] ?? 0));

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-zinc-500">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: farbe }} aria-hidden />
            {klausur.fach} · {klausur.titel}
          </p>
          <h1 className="seitentitel">Vorbereitung vs. Klausur</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Jede der {k.aufgaben} Aufgaben der echten Klausur wurde mit unserem Material verglichen: Altklausuren, Probeklausuren, Fragen zu den Vorlesungen,
            Übungsblätter und Karteikarten. Der Vergleich läuft über die Wörter der Aufgaben, er ist also eine gute Schätzung, kein Urteil.
          </p>
        </div>

        <section className="karte flex flex-col gap-3">
          <h2 className="abschnitt">Trefferquote</h2>
          <div className="grid grid-cols-2 gap-2">
            <Zahl wert={pz(k.themenTreffer)} text="der Aufgaben-Themen kamen in unserem Material vor" />
            <Zahl wert={pz(k.aufgabenTreffer)} text="der Aufgaben hatten wir ähnlich geübt" klein={`davon ${pz(k.sehrAehnlich)} sehr ähnlich`} />
            {quellen.slice(0, 2).map((q) => (
              <Zahl key={q} wert={pz(k.jeQuelle[q] ?? 0)} text={`ähnlich in ${IN[q]}`} />
            ))}
          </div>
          <ul className="flex flex-col gap-1 text-sm">
            {quellen.slice(2).map((q) => (
              <li key={q} className="flex justify-between gap-3">
                <span className="text-zinc-600 dark:text-zinc-300">Ähnlich in {IN[q]}</span>
                <span className="shrink-0 whitespace-nowrap tabular-nums font-medium">{pz(k.jeQuelle[q] ?? 0)}</span>
              </li>
            ))}
          </ul>
        </section>

        {erg ? (
          <section className="karte flex flex-col gap-2 text-sm">
            <h2 className="abschnitt">Dein Ergebnis und deine Übung</h2>
            <p>
              In der Klausur hast du ungefähr <b className="tabular-nums">{erg.prozent.toLocaleString("de-DE")} %</b>.
              {simSchnitt !== null ? (
                <>
                  {" "}In deinen {simListe.length} Prüfungs-Simulationen davor waren es im Schnitt <b className="tabular-nums">{Math.round(simSchnitt)} %</b>.{" "}
                  {simSchnitt - erg.prozent > 5
                    ? "Die Simulationen waren also leichter als die echte Klausur."
                    : erg.prozent - simSchnitt > 5
                      ? "Die echte Klausur lief also besser als die Simulationen."
                      : "Die Simulationen haben dein Ergebnis gut vorhergesagt."}
                </>
              ) : (
                " Vor der Klausur gab es keine Prüfungs-Simulation zum Vergleich."
              )}
            </p>
            {trotzFalsch.length > 0 && (
              <p className="text-zinc-600 dark:text-zinc-300">
                {trotzFalsch.length} Aufgaben hattest du ähnlich geübt und trotzdem falsch: {trotzFalsch.map((x) => x.thema.replace(/^\w+ · /, "")).join(", ")}.
              </p>
            )}
          </section>
        ) : klausur.eintragen ? (
          <Link href={klausur.eintragen} className="karte karte-link text-sm">
            <b>Trag deine Antworten ein,</b> dann steht hier auch, wie gut deine Probeklausuren und Simulationen dein Ergebnis vorhergesagt haben.
          </Link>
        ) : null}

        <section className="karte flex flex-col gap-2 text-sm">
          <h2 className="abschnitt">Wie gut waren die Altklausuren?</h2>
          <p>
            {pz(k.altThemen)} der Klausurthemen kamen schon in Altklausuren vor, und zu {pz(k.jeQuelle.altklausur ?? 0)} der Aufgaben gab es eine ähnliche
            Altklausur-Aufgabe.
            {k.altNeuGegenAlt
              ? k.altNeuGegenAlt.neu > k.altNeuGegenAlt.alt + 0.02
                ? " Die Altklausuren der letzten drei Jahre trafen im Schnitt besser als ältere."
                : k.altNeuGegenAlt.alt > k.altNeuGegenAlt.neu + 0.02
                  ? " Ältere Altklausuren trafen sogar besser als die neuesten."
                  : " Neuere und ältere Altklausuren trafen etwa gleich gut."
              : ""}
          </p>
          {k.besteAltklausuren.length > 0 && (
            <p className="text-zinc-600 dark:text-zinc-300">
              Am nächsten dran: {k.besteAltklausuren.slice(0, 3).map((x) => `${x.herkunft.replace(/^Altklausur\s*/, "")} (${x.treffer} Aufgaben)`).join(", ")}.
            </p>
          )}
          <p className="text-zinc-600 dark:text-zinc-300">
            Format: {pz(k.rechnenEcht)} Rechenaufgaben in der echten Klausur
            {k.rechnenProbe !== null ? `, ${pz(k.rechnenProbe)} in unseren Probeklausuren` : ""}. {pz(k.typGeuebt)} der Aufgaben hatten wir im gleichen
            Aufgabentyp geübt (Multiple Choice als Multiple Choice, Rechnen als Rechnen).
          </p>
        </section>

        <section className="karte flex flex-col gap-3">
          <div>
            <h2 className="abschnitt">Themen: erwartet gegen echt</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Erwartet = so oft kam die Vorlesung in den Altklausuren dran, umgerechnet auf diese Klausur. Übereinstimmung: {pz(k.themenPassung)}.
            </p>
          </div>
          <ul className="flex flex-col gap-2.5">
            {k.themen
              .filter((t) => t.echt > 0 || t.erwartet >= 0.5)
              .map((t) => (
                <li key={t.vorlesung} className="text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 leading-snug">{t.vorlesung}</span>
                    <span className="shrink-0 tabular-nums text-xs text-zinc-500">
                      <b className="text-zinc-900 dark:text-zinc-100">{t.echt}</b> echt · {t.erwartet.toLocaleString("de-DE")} erwartet
                    </span>
                  </div>
                  <div className="mt-1 flex flex-col gap-0.5" aria-hidden>
                    <span className="balken h-1.5">
                      <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(t.echt / maxThema) * 100}%`, background: farbe }} />
                    </span>
                    <span className="balken h-1">
                      <span className="absolute inset-y-0 left-0 rounded-full bg-zinc-400/70" style={{ width: `${(t.erwartet / maxThema) * 100}%` }} />
                    </span>
                  </div>
                </li>
              ))}
          </ul>
          <p className="text-xs text-zinc-500">Oberer Balken: echte Klausur, unterer Balken: Erwartung aus den Altklausuren.</p>
          {(unterschaetzt.length > 0 || nichtDran.length > 0) && (
            <div className="flex flex-col gap-1.5 rounded-xl bg-zinc-50 px-3 py-2.5 text-sm dark:bg-zinc-800/60">
              {unterschaetzt.length > 0 && (
                <p>
                  <b>Öfter dran als erwartet:</b> {unterschaetzt.map((t) => t.vorlesung).join("; ")}.
                </p>
              )}
              {nichtDran.length > 0 && (
                <p>
                  <b>Erwartet, kam aber nicht:</b> {nichtDran.map((t) => t.vorlesung).join("; ")}.
                </p>
              )}
            </div>
          )}
        </section>

        <section className="karte flex flex-col gap-2 text-sm">
          <h2 className="abschnitt">Was gefehlt hat</h2>
          {luecken.length ? (
            <ul className="flex flex-col gap-1.5">
              {luecken.map((x) => (
                <li key={x.id}>
                  <b>{x.thema}</b>
                  <span className="text-zinc-500"> · {x.stufe === "thema" ? "Thema geübt, aber keine ähnliche Aufgabe" : "gar nicht geübt"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-zinc-500">Nichts: Zu jeder Aufgabe gab es ähnliches Material.</p>
          )}
          <h2 className="abschnitt mt-2">Viel geübt, kam aber nicht dran</h2>
          {umsonst.length ? (
            <ul className="flex flex-col gap-1">
              {umsonst.map((t) => (
                <li key={t.vorlesung} className="flex justify-between gap-3">
                  <span className="min-w-0 leading-snug">{t.vorlesung}</span>
                  <span className="shrink-0 tabular-nums text-zinc-500">{t.geuebt} Fragen geübt</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-zinc-500">Keine Vorlesung, die du geübt hast, fehlte ganz in der Klausur.</p>
          )}
          <p className="text-xs text-zinc-500">Überflüssig war das trotzdem nicht ganz: In der nächsten Klausur (z. B. einer Nachklausur) kann es drankommen.</p>
        </section>

        <details className="karte group">
          <summary className="flex cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
            Alle {k.aufgaben} Aufgaben im Einzelnen
            <svg viewBox="0 0 20 20" className="h-5 w-5 text-zinc-400 transition-transform group-open:rotate-180" aria-hidden>
              <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <ul className="mt-3 flex flex-col divide-y divide-zinc-100 dark:divide-zinc-800">
            {k.abgleich.map((x) => {
              const beste = (Object.entries(x.beste) as [Quelle, NonNullable<AufgabenAbgleich["beste"][Quelle]>][]).sort((a, b) => b[1].score - a[1].score)[0];
              return (
                <li key={x.id} className="flex flex-col gap-1 py-2.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{x.thema}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STUFE[x.stufe][1]}`}>{STUFE[x.stufe][0]}</span>
                  </div>
                  {beste && (x.stufe === "sehr" || x.stufe === "aehnlich") && (
                    <p className="text-xs text-zinc-500">
                      Am ähnlichsten: {beste[1].herkunft} ({QUELLE_NAME[beste[0]]})
                    </p>
                  )}
                  {x.vorlesung && <p className="text-xs text-zinc-500">Vorlesung: {x.vorlesung}</p>}
                </li>
              );
            })}
          </ul>
        </details>

        {regeln && (
          <section className="karte flex flex-col gap-2 text-sm">
            <h2 className="abschnitt">Was die App daraus lernt</h2>
            <p className="text-zinc-600 dark:text-zinc-300">
              Jedes Fach ist anders, deshalb überträgt die App keine Themen oder Aufgaben auf andere Fächer, sondern nur Erfahrungswerte
              {regeln.basis ? ` (bisher aus ${regeln.basis} echten Klausur${regeln.basis === 1 ? "" : "en"})` : ""}:
            </p>
            <ul className="flex flex-col gap-1">
              <li className="flex justify-between gap-3">
                <span>Altklausur-Aufgaben kommen ähnlich wieder</span>
                <b className="shrink-0 whitespace-nowrap tabular-nums">{pz(regeln.altAufgaben)}</b>
              </li>
              <li className="flex justify-between gap-3">
                <span>Themen der Klausur stehen in Altklausuren</span>
                <b className="shrink-0 whitespace-nowrap tabular-nums">{pz(regeln.altThemen)}</b>
              </li>
              <li className="flex justify-between gap-3">
                <span>Altklausur-Häufigkeit sagt die Themen voraus</span>
                <b className="shrink-0 whitespace-nowrap tabular-nums">{pz(regeln.themenPassung)}</b>
              </li>
              <li className="flex justify-between gap-3">
                <span>Unser Material deckt die Aufgaben ab</span>
                <b className="shrink-0 whitespace-nowrap tabular-nums">{pz(regeln.abdeckung)}</b>
              </li>
            </ul>
            <p className="text-zinc-600 dark:text-zinc-300">
              Das nutzt die App in allen Fächern: Beim Üben neuer Fragen, in Probeklausuren und Simulationen kommen Themen, die in den Altklausuren des
              jeweiligen Fachs oft drankamen, öfter dran, und Altklausur-Aufgaben zählen mehr. Die Prognose auf der Startseite rechnet mit der Abdeckung.
              Neue Fragen und Probeklausuren richtet Claude enger an den Altklausuren des Fachs aus. Sobald ein Fach selbst eine echte Klausur hatte,
              gelten dort seine eigenen Werte. Nach jeder weiteren eingetragenen Klausur rechnet die App alles neu.
            </p>
          </section>
        )}
      </main>
    </>
  );
}
