import { Segment } from "@/components/Auswahl";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { festeTitel, ladeSims, ladeThemenTitel, themaName } from "@/lib/simVerlaufDaten";
import { datumKurz, detailPunkte, klausurName, prozentVon, type SimDetailGespeichert } from "@/lib/simVerlauf";
import { festeKarten, festNachThema } from "@/lib/festeKlausuren";
import { kartenHtml } from "@/lib/karten";
import { noteText, notenFarbe } from "@/lib/noten";
import { ladeMitglieder } from "@/lib/gruppeDaten";
import { ladeFaecher, fachVon } from "@/lib/gliederung";
import { kurz } from "@/lib/farben";
import { zahlText } from "@/lib/gvwlProbeklausuren";
import type { Karte } from "@/components/Abfrage";
import type { KatalogFrage } from "@/lib/lernen";

export const dynamic = "force-dynamic";

const B_TEXT = { richtig: "Richtig", teilweise: "Teilweise", falsch: "Falsch" } as const;
const B_FARBE = {
  richtig: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  teilweise: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  falsch: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
} as const;
const BUCHSTABE = "ABCDEFGHIJ";

/** Ein einzelner Simulations-Versuch: jede Frage mit eigener Antwort, richtiger Lösung und was falsch war (auch die von Fynn bzw. Tom) */
export default async function SimVersuch({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ nur?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user } = await requireUser();
  if (!user) notFound();
  const [s] = await ladeSims(supabase, { id });
  if (!s) notFound();
  const [mitglieder, faecher, titel, runde] = await Promise.all([
    ladeMitglieder(supabase, user.id),
    ladeFaecher(supabase).catch(() => []),
    ladeThemenTitel(supabase, [s]),
    s.runde_id ? supabase.from("simulationen").select("id, user_id, note, punkte, gesamt").eq("runde_id", s.runde_id).neq("id", s.id) : Promise.resolve({ data: [] }),
  ]);
  const person = mitglieder.find((m) => m.id === s.user_id);
  const ich = s.user_id === user.id;
  const name = ich ? "Du" : person?.name ?? "Unbekannt";
  const fach = s.course_id ? fachVon(faecher, s.course_id) : undefined;

  // Fragen wieder zusammensetzen: feste Klausuren aus dem Code, gemischte aus dem Lernmaterial
  const katalogIds = [...new Set(s.details.map((d) => d.t).filter((t) => t && !festNachThema(t)))];
  const kataloge = new Map<string, KatalogFrage[]>();
  if (katalogIds.length) {
    const { data } = await supabase.from("lernthemen").select("id, katalog").in("id", katalogIds);
    for (const t of (data ?? []) as { id: string; katalog: KatalogFrage[] | null }[]) kataloge.set(t.id, t.katalog ?? []);
  }
  const roh: (Karte | null)[] = s.details.map((d) => {
    const fest = festNachThema(d.t);
    if (fest) return festeKarten(fest.fach, fest.klausur.nr, s.course_id ?? "")[d.n] ?? null;
    const f = kataloge.get(d.t)?.[d.n];
    return f ? { ...f } : null;
  });
  const html = kartenHtml(roh.filter((k): k is Karte => !!k));
  let j = 0;
  const karten = roh.map((k) => (k ? html[j++] : null));

  const nurFehler = sp.nur === "fehler";
  const zeilen = s.details.map((d, i) => ({ d, k: karten[i], i })).filter((z) => !nurFehler || z.d.b !== "richtig");
  const alteVersion = s.details.every((d) => d.a === undefined);
  const andere = ((runde.data ?? []) as { id: string; user_id: string; note: number; punkte: number; gesamt: number }[]).map((x) => ({
    ...x,
    name: x.user_id === user.id ? "Du" : mitglieder.find((m) => m.id === x.user_id)?.name ?? "Jemand",
  }));
  const zaehlen = { richtig: 0, teilweise: 0, falsch: 0 };
  for (const d of s.details) zaehlen[d.b] = (zaehlen[d.b] ?? 0) + 1;

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href={`/lernen/simulation/verlauf${ich ? "" : `?wer=${s.user_id}`}`} className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
          ← Verlauf
        </Link>
        <div>
          <h1 className="seitentitel">
            {fach ? kurz(fach.name) : "Simulation"}: {klausurName(s.details, festeTitel)}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {name} · {datumKurz(s.created_at)} · {s.dauer_sek ? `${Math.round(s.dauer_sek / 60)} von ${s.minuten} Minuten` : `${s.minuten} Minuten`}
            {s.runde_id ? " · gemeinsam geschrieben" : ""}
          </p>
        </div>

        <section className="karte flex flex-wrap items-center gap-6">
          <div>
            <div className={`text-4xl font-bold tabular-nums ${notenFarbe(s.note)}`}>{noteText(s.note)}</div>
            <div className="text-xs text-zinc-500">Prognose-Note</div>
          </div>
          <div>
            <div className="text-2xl font-semibold tabular-nums">
              {String(s.punkte).replace(".", ",")}/{s.gesamt}
            </div>
            <div className="text-xs text-zinc-500">Punkte ({Math.round(prozentVon(s))} %)</div>
          </div>
          <div className="text-sm text-zinc-500">
            {zaehlen.richtig} richtig · {zaehlen.teilweise} teilweise · {zaehlen.falsch} falsch
          </div>
        </section>

        {andere.length > 0 && (
          <section className="karte flex flex-col gap-1 text-sm">
            <h2 className="abschnitt mb-1">Dieselbe Runde</h2>
            {andere.map((x) => (
              <Link key={x.id} href={`/lernen/simulation/verlauf/${x.id}`} className="flex items-center justify-between gap-3 hover:text-accent-600">
                <span>{x.name}</span>
                <span className="tabular-nums text-zinc-500">
                  {String(Number(x.punkte)).replace(".", ",")}/{Number(x.gesamt)} P. · <b className={notenFarbe(Number(x.note))}>{noteText(Number(x.note))}</b>
                </span>
              </Link>
            ))}
          </section>
        )}

        {zaehlen.teilweise + zaehlen.falsch > 0 && zaehlen.teilweise + zaehlen.falsch < s.details.length && (
          <div>
            <Segment
              name="Fragen"
              wert={nurFehler ? "fehler" : "alle"}
              optionen={[
                { wert: "alle", text: "Alle Fragen", anzahl: s.details.length, href: `/lernen/simulation/verlauf/${s.id}` },
                { wert: "fehler", text: "Nur Fehler", anzahl: zaehlen.teilweise + zaehlen.falsch, href: `/lernen/simulation/verlauf/${s.id}?nur=fehler` },
              ]}
            />
          </div>
        )}
        {alteVersion && (
          <p className="rounded-xl bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-300">
            Bei diesem älteren Versuch wurde nur die Bewertung je Frage gespeichert, noch nicht die angekreuzten Antworten. Lösung und Bewertung siehst du trotzdem. Ab jetzt wird jede Antwort mitgespeichert.
          </p>
        )}

        <ol className="flex flex-col gap-3">
          {zeilen.map(({ d, k, i }) => (
            <li key={i} className="karte flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
                <span>
                  Frage {i + 1}
                  {themaName(d, titel) ? ` · ${themaName(d, titel)}` : ""}
                </span>
                <span className={`rounded-full px-2 py-0.5 font-semibold ${B_FARBE[d.b]}`}>
                  {B_TEXT[d.b]} · {String(detailPunkte(d)).replace(".", ",")}/{d.max} P.
                </span>
              </div>
              {k ? <Frage k={k} d={d} /> : <p className="text-sm text-zinc-500">Diese Frage gibt es im Lernmaterial nicht mehr.</p>}
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}

/** Eine Frage: eigene Antwort, richtige Lösung, was falsch war */
function Frage({ k, d }: { k: Karte; d: SimDetailGespeichert }) {
  const gewaehlt = Array.isArray(d.a) ? d.a : null;
  const text = typeof d.a === "string" ? d.a : null;
  const fehler: string[] = [];
  if (k.optionen && gewaehlt) {
    const falschAn = gewaehlt.filter((x) => !k.optionen![x]?.richtig).map((x) => BUCHSTABE[x]);
    const vergessen = k.optionen.flatMap((o, x) => (o.richtig && !gewaehlt.includes(x) ? [BUCHSTABE[x]] : []));
    if (!gewaehlt.length) fehler.push("Nichts angekreuzt.");
    if (falschAn.length) fehler.push(`Falsch angekreuzt: ${falschAn.join(", ")}.`);
    if (vergessen.length) fehler.push(`Nicht angekreuzt, obwohl richtig: ${vergessen.join(", ")}.`);
    if (k.kreuze && gewaehlt.length > k.optionen.filter((o) => o.richtig).length) fehler.push("Mehr Kreuze als richtige Antworten, deshalb 0 Punkte.");
  }
  if (k.zahl && d.b !== "richtig") fehler.push(text ? `Eingegeben: ${text}, richtig wäre ${zahlText(k.zahl.wert)}.` : d.a === undefined ? "" : "Lösungsfeld leer gelassen.");
  return (
    <>
      <div className="font-semibold leading-snug" dangerouslySetInnerHTML={{ __html: k.h?.frage ?? k.frage }} />
      {k.optionen && (
        <div className="flex flex-col gap-1.5 text-sm">
          {k.optionen.map((o, x) => {
            const an = gewaehlt?.includes(x) ?? false;
            return (
              <div
                key={x}
                className={`flex gap-2.5 rounded-lg border p-2 ${
                  o.richtig ? "border-emerald-300 bg-emerald-50/60 dark:border-emerald-500/40 dark:bg-emerald-500/10" : an ? "border-red-300 bg-red-50/60 dark:border-red-500/40 dark:bg-red-500/10" : "border-zinc-200 dark:border-zinc-700"
                }`}
              >
                <span className="w-4 shrink-0 font-semibold text-zinc-500">{BUCHSTABE[x]}</span>
                <span className={`mt-0.5 h-4 w-4 shrink-0 rounded border-2 ${an ? "border-zinc-700 bg-zinc-700 dark:border-zinc-200 dark:bg-zinc-200" : "border-zinc-300 dark:border-zinc-600"}`} aria-label={an ? "angekreuzt" : "nicht angekreuzt"} />
                <span className="min-w-0 flex-1" dangerouslySetInnerHTML={{ __html: o.html ?? o.text }} />
                <span className="shrink-0 text-xs font-semibold">
                  {o.richtig ? <span className="text-emerald-700 dark:text-emerald-400">richtig</span> : an ? <span className="text-red-600 dark:text-red-400">falsch</span> : null}
                </span>
              </div>
            );
          })}
          {gewaehlt && <p className="text-xs text-zinc-500">Kästchen gefüllt = angekreuzt</p>}
        </div>
      )}
      {k.zahl && (
        <p className="text-sm">
          Eingabe: <b>{text ?? (d.a === undefined ? "nicht gespeichert" : "leer")}</b> · richtig: <b className="text-emerald-700 dark:text-emerald-400">{zahlText(k.zahl.wert)}</b>
        </p>
      )}
      {!k.optionen && !k.zahl && (
        <div className="rounded-xl bg-zinc-50 p-3 text-sm whitespace-pre-wrap dark:bg-zinc-800/60">
          <p className="mb-1 text-xs font-semibold text-zinc-500">Antwort</p>
          {text ?? <span className="text-zinc-500">{d.a === undefined ? "nicht gespeichert" : "leer gelassen"}</span>}
        </div>
      )}
      {(fehler.filter(Boolean).length > 0 || d.kf) && d.b !== "richtig" && (
        <div className="rounded-xl bg-red-50 p-3 text-sm dark:bg-red-500/10">
          <p className="mb-0.5 text-xs font-semibold text-red-700 dark:text-red-300">Was falsch war</p>
          {fehler.filter(Boolean).map((f) => (
            <p key={f}>{f}</p>
          ))}
          {d.kf && <p>KI: {d.kf}</p>}
        </div>
      )}
      {d.kf && d.b === "richtig" && <p className="text-sm text-zinc-500">KI: {d.kf}</p>}
      <details className="text-sm" open={d.b !== "richtig"}>
        <summary className="cursor-pointer text-zinc-500">Lösung</summary>
        {k.h?.schritte?.map((x, n) => <div key={n} className="mt-1" dangerouslySetInnerHTML={{ __html: `${n + 1}. ${x}` }} />)}
        <div className="mt-2 border-l-4 border-accent-400 pl-3" dangerouslySetInnerHTML={{ __html: k.h?.antwort ?? k.antwort }} />
      </details>
    </>
  );
}
