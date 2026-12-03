import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Avatar, PERSONEN_FARBEN } from "@/components/Avatar";
import { DuellStarten, FragenDuellKnopf, type KursWahl } from "@/components/DuellStarten";
import { requireUser } from "@/lib/supabase/server";
import { ladeLetzte, ladeMitglieder, ladeRpcSeiten } from "@/lib/gruppeDaten";
import { KEINE_EXTRAS, fuehrend, lerntGerade, rangliste, type Extras, sitztProKurs, staerkenVon, zuletztText, type Platz, type TagZeile, type ZeitZeile } from "@/lib/gruppe";
import { eigenerStand, gewinner, summe, zufallsAuswahl, type Duell, type DuellAntwort } from "@/lib/duell";
import { anzeigeName, kurzTitel } from "@/lib/lernen";
import { kurz, kursFarbe } from "@/lib/farben";
import { dauer } from "@/lib/fortschritt";
import { fmtDatum, tagKey, wochenStart } from "@/lib/zeit";
import { DuellKnoepfe } from "@/components/DuellKnoepfe";

export const dynamic = "force-dynamic";

type ThemaZeile = { id: string; titel: string; course_id: string; katalog_anzahl: number | null; courses: { name: string } | null };

export default async function DuellSeite() {
  const { supabase, user } = await requireUser();
  if (!user) return null;
  const heute = tagKey(new Date());
  const montag = wochenStart();
  const [mitglieder, tage, zeiten, { data: dz }, { data: th }, letzte, stunden] = await Promise.all([
    ladeMitglieder(supabase, user.id),
    ladeRpcSeiten<TagZeile>(supabase, "gruppe_tage", { p_seit: "2026-01-01T00:00:00Z" }),
    ladeRpcSeiten<ZeitZeile>(supabase, "gruppe_lernzeit", { p_seit: "2026-01-01" }),
    supabase.from("duelle").select("*").order("created_at", { ascending: false }).limit(60),
    supabase.from("lernthemen").select("id, titel, course_id, katalog_anzahl, courses(name)").eq("status", "fertig").order("titel"),
    ladeLetzte(supabase),
    ladeRpcSeiten<{ user_id: string; stunde: number; anzahl: number }>(supabase, "gruppe_stunden", {}),
  ]);

  if (mitglieder.length < 2) {
    return (
      <>
        <Nav />
        <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6 sm:px-6 lg:py-10">
          <h1 className="seitentitel">Duell & Rangliste</h1>
          <p className="karte text-sm text-zinc-500">
            {mitglieder.length === 0
              ? "Die Datenbank ist noch nicht für Duelle vorbereitet. Gleich wieder versuchen."
              : "Noch niemand in deiner Lerngruppe. Sobald ein Kommilitone einen eigenen Account hat, könnt ihr euch hier messen."}
          </p>
        </main>
      </>
    );
  }

  const farbe = new Map(mitglieder.map((m, i) => [m.id, PERSONEN_FARBEN[i % PERSONEN_FARBEN.length]]));
  const ich = mitglieder.find((m) => m.ich)!;
  const andere = mitglieder.filter((m) => !m.ich);

  // Duelle + ihre Antworten
  const duelle = (dz ?? []) as Duell[];
  const ids = duelle.map((d) => d.id);
  const { data: da } = ids.length ? await supabase.from("duell_antworten").select("*").in("duell_id", ids) : { data: [] };
  const antworten = (da ?? []) as DuellAntwort[];
  const vonDuell = (id: string) => antworten.filter((a) => a.duell_id === id);
  const fertige = duelle.filter((d) => d.status === "fertig");
  const siege = new Map<string, number>();
  for (const d of fertige) {
    const g = gewinner(d, vonDuell(d.id));
    if (g) siege.set(g, (siege.get(g) ?? 0) + 1);
  }
  const laufende = duelle.filter((d) => d.status === "laeuft" || (d.status === "offen" && Date.now() - Date.parse(d.created_at) < 30 * 60000));


  // Themen und Kurse
  const themen = (th ?? []) as unknown as ThemaZeile[];
  // Kurze Namen (VWL, WiPäd …); Vorlesung und Übungsgruppe mit gleichem Namen zusammenfassen
  const kursName = new Map<string, string>();
  for (const t of themen) if (t.courses) kursName.set(t.course_id, kurz(anzeigeName(t.courses.name)));
  const gruppeVon = new Map<string, string>(); // Kurs-ID → erste Kurs-ID mit gleichem Namen
  for (const [id, name] of kursName) gruppeVon.set(id, [...kursName].find(([, n]) => n === name)![0]);
  const kurse: KursWahl[] = [...kursName].filter(([id]) => gruppeVon.get(id) === id).map(([id, name]) => ({
    id,
    name,
    farbe: kursFarbe(name),
    themen: themen
      .filter((t) => gruppeVon.get(t.course_id) === id)
      .map((t) => ({ id: t.id, titel: kurzTitel(t.titel), fragen: t.katalog_anzahl ?? 0 })),
  }));
  const proKurs = sitztProKurs(
    themen.map((t) => ({ id: t.id, course_id: gruppeVon.get(t.course_id) ?? t.course_id, anzahl: t.katalog_anzahl ?? 0 })),
    letzte,
    mitglieder.map((m) => m.id),
  );
  const themaIds = new Set(themen.map((t) => t.id));

  // Zusatzwerte für Abzeichen
  const extras = new Map<string, Extras>();
  for (const m of mitglieder) {
    const e: Extras = { ...KEINE_EXTRAS };
    for (const st of stunden.filter((x) => x.user_id === m.id)) {
      if (st.stunde < 5) e.nacht += st.anzahl;
      else if (st.stunde < 8) e.frueh += st.anzahl;
    }
    for (const d of fertige.filter((x) => m.id === x.von || m.id === x.gegen)) {
      e.duelle++;
      const a = vonDuell(d.id).filter((x) => x.user_id === m.id);
      if (a.length === d.fragen.length && a.every((x) => x.bewertung === "richtig")) e.perfekt++;
    }
    e.blitz = antworten.filter((x) => x.user_id === m.id && x.bewertung === "richtig" && x.gewaehlt && x.ms !== null && x.ms < 3000).length;
    e.bestesFach = Math.max(0, ...[...proKurs.values()].filter((k) => k.gesamt >= 20).map((k) => Math.round(((k.sitzt.get(m.id) ?? 0) / k.gesamt) * 100)));
    const proTag = new Map<string, number>();
    for (const z of zeiten.filter((x) => x.user_id === m.id)) proTag.set(z.tag, (proTag.get(z.tag) ?? 0) + z.sekunden);
    e.lernzeitBesterTag = Math.max(0, ...proTag.values());
    extras.set(m.id, e);
  }
  // Vorlesung + Übungsgruppe als ein Fach zählen
  const tageFach = tage.map((t) => ({ ...t, course_id: gruppeVon.get(t.course_id) ?? t.course_id }));
  const plaetze = rangliste(mitglieder, tageFach, zeiten, siege, heute, montag, extras);
  const sortiert = [...plaetze].sort((a, b) => b.xpWoche - a.xpWoche);

  return (
    <>
      <Nav />
      <main className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6 lg:py-10">
        <header>
          <h1 className="seitentitel">Duell & Rangliste</h1>
          <p className="mt-1 text-sm text-zinc-500">Wer lernt mehr, wer weiß mehr? Die Wochenwertung startet jeden Montag neu.</p>
        </header>

        {/* Wer ist gerade da? */}
        <div className="flex flex-wrap gap-2">
          {mitglieder.map((m) => (
            <span key={m.id} className="chip !gap-2 !py-1 !pl-1 !pr-3">
              <Avatar name={m.name} farbe={farbe.get(m.id)!} groesse={22} online={lerntGerade(m.zuletzt)} />
              {m.ich ? "Du" : m.name}: {lerntGerade(m.zuletzt) ? "lernt gerade" : `zuletzt ${zuletztText(m.zuletzt)}`}
            </span>
          ))}
        </div>

        {/* Laufende Duelle und Einladungen */}
        {laufende.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className="abschnitt">Laufende Duelle</h2>
            {laufende.map((d) => {
              const gegner = mitglieder.find((m) => m.id === (d.von === user.id ? d.gegen : d.von));
              const a = vonDuell(d.id);
              const meinStand = eigenerStand(a, user.id, d.fragen.length);
              const seinStand = eigenerStand(a, gegner?.id ?? "", d.fragen.length);
              const einladung = d.status === "offen" && d.gegen === user.id;
              const text =
                d.modus === "live"
                  ? d.status === "offen"
                    ? einladung
                      ? `${gegner?.name} wartet auf dich – live!`
                      : `Du wartest auf ${gegner?.name}`
                    : "Live-Duell läuft"
                  : meinStand >= d.fragen.length
                    ? `Du bist fertig, ${gegner?.name} spielt noch (${seinStand}/${d.fragen.length})`
                    : d.von === user.id
                      ? `Deine Herausforderung: ${meinStand}/${d.fragen.length} gespielt`
                      : `${gegner?.name} fordert dich heraus!`;
              return (
                <div key={d.id} className={`karte flex flex-wrap items-center gap-3 ${einladung || (d.von !== user.id && meinStand === 0) ? "ring-2 ring-accent-400" : ""}`}>
                  <span className="text-2xl">{d.modus === "live" ? "📺" : "📨"}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{text}</p>
                    <p className="text-sm text-zinc-500">
                      {d.titel} · {d.fragen.length} Fragen · {d.sekunden} s pro Frage
                    </p>
                  </div>
                  <DuellKnoepfe id={d.id} einladung={einladung} meins={d.von === user.id} spielen={meinStand < d.fragen.length || d.modus === "live"} />
                </div>
              );
            })}
          </section>
        )}

        <DuellStarten gegner={andere.map((m) => ({ id: m.id, name: m.name }))} kurse={kurse} />

        {/* Wochen-Rangliste */}
        <section className="flex flex-col gap-3">
          <h2 className="abschnitt">Diese Woche</h2>
          <div className={`grid gap-3 ${sortiert.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            {sortiert.map((p, i) => (
              <div key={p.mitglied.id} className={`karte relative flex items-center gap-4 overflow-hidden ${i === 0 && p.xpWoche > 0 ? "ring-2 ring-amber-400" : ""}`}>
                <span className="absolute top-3 right-4 text-3xl font-black text-zinc-100 dark:text-zinc-800">#{i + 1}</span>
                <span className="relative">
                  <Avatar name={p.mitglied.name} farbe={farbe.get(p.mitglied.id)!} groesse={56} online={lerntGerade(p.mitglied.zuletzt)} />
                  {i === 0 && p.xpWoche > 0 && <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-2xl">👑</span>}
                </span>
                <div className="relative min-w-0">
                  <p className="font-semibold">{p.mitglied.ich ? `${p.mitglied.name} (du)` : p.mitglied.name}</p>
                  <p className="text-3xl font-bold tabular-nums tracking-tight">
                    {p.xpWoche.toLocaleString("de-DE")} <span className="text-base font-semibold text-zinc-400">XP</span>
                  </p>
                  <p className="text-xs text-zinc-500">
                    {p.serie > 0 ? `🔥 ${p.serie} ${p.serie === 1 ? "Tag" : "Tage"} Serie · ` : ""}
                    {p.siege} {p.siege === 1 ? "Duellsieg" : "Duellsiege"}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <Vergleich plaetze={plaetze} farbe={farbe} />
          <WochenBalken plaetze={plaetze} farbe={farbe} />
          <p className="text-xs text-zinc-400">XP: gewusst 10, teilweise 5, nicht gewusst 2 (Fleiß zählt auch). Quizduell-Antworten zählen mit.</p>
        </section>

        {/* Wer weiß mehr – je Fach */}
        {proKurs.size > 0 && (
          <section className="karte flex flex-col gap-3">
            <h2 className="abschnitt">Wer weiß mehr? (Fragen, die sitzen)</h2>
            {[...proKurs]
              .filter(([, k]) => k.gesamt > 0)
              .map(([kid, k]) => (
                <div key={kid} className="flex flex-col gap-1">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <span className="inline-block h-2 w-2 rounded-full" style={{ background: kursFarbe(kursName.get(kid) ?? "") }} />
                    {kursName.get(kid) ?? "Kurs"} <span className="text-xs font-normal text-zinc-400">· {k.gesamt} Fragen</span>
                  </p>
                  {mitglieder.map((m) => {
                    const pr = Math.round(((k.sitzt.get(m.id) ?? 0) / k.gesamt) * 100);
                    return (
                      <div key={m.id} className="flex items-center gap-2 text-xs">
                        <span className="w-12 truncate text-zinc-500">{m.ich ? "Du" : m.name}</span>
                        <span className="balken h-2 flex-1">
                          <span className="absolute inset-y-0 left-0 rounded-full transition-all" style={{ width: `${pr}%`, background: farbe.get(m.id) }} />
                        </span>
                        <span className="w-10 text-right tabular-nums text-zinc-500">{pr} %</span>
                      </div>
                    );
                  })}
                </div>
              ))}
          </section>
        )}

        {/* Stärken tauschen */}
        {andere.map((m) => {
          const seine = staerkenVon(letzte, m.id, user.id).filter((f) => themaIds.has(f.thema_id));
          const meine = staerkenVon(letzte, user.id, m.id).filter((f) => themaIds.has(f.thema_id));
          if (!seine.length && !meine.length) return null;
          return (
            <section key={m.id} className="grid gap-3 sm:grid-cols-2">
              <div className="karte flex flex-col items-start gap-2">
                <p className="text-2xl">🧠</p>
                <p className="font-semibold">
                  {m.name} weiß {seine.length} {seine.length === 1 ? "Frage" : "Fragen"}, die bei dir noch nicht sitzen
                </p>
                <p className="text-sm text-zinc-500">Von {m.name}s Stärken lernen: genau diese Fragen üben.</p>
                {seine.length > 0 && (
                  <Link href={`/duell/staerken?von=${m.id}`} className="knopf mt-auto">
                    {Math.min(seine.length, 40)} Fragen üben
                  </Link>
                )}
              </div>
              <div className="karte flex flex-col items-start gap-2">
                <p className="text-2xl">💪</p>
                <p className="font-semibold">
                  Du weißt {meine.length} {meine.length === 1 ? "Frage" : "Fragen"}, die {m.name} noch nicht sicher kann
                </p>
                <p className="text-sm text-zinc-500">Fordere {m.name} mit genau diesen Fragen heraus (oder erklär sie ihm).</p>
                {meine.length > 0 && (
                  <span className="mt-auto">
                    <FragenDuellKnopf gegen={m.id} fragen={zufallsAuswahl(meine, 10).map((f) => ({ t: f.thema_id, n: f.nr }))} text={`⚔️ Mit ${Math.min(meine.length, 10)} davon herausfordern`} />
                  </span>
                )}
              </div>
            </section>
          );
        })}

        {/* Abzeichen */}
        <section className="karte flex flex-col gap-3">
          <h2 className="abschnitt">Abzeichen</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {plaetze.map((p) => (
              <div key={p.mitglied.id}>
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  <Avatar name={p.mitglied.name} farbe={farbe.get(p.mitglied.id)!} groesse={22} />
                  {p.mitglied.ich ? "Du" : p.mitglied.name} · {p.abzeichen.filter((a) => a.hat).length}/{p.abzeichen.length}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {p.abzeichen.map((a) => (
                    <span key={a.id} title={`${a.text}${a.stand ? ` (${a.stand})` : ""}`} className={`chip !py-1 ${a.hat ? "!bg-amber-100 !text-amber-900 dark:!bg-amber-500/15 dark:!text-amber-200" : "opacity-45 grayscale"}`}>
                      {a.emoji} {a.titel}
                      {a.stand && <span className="text-[10px] font-normal tabular-nums opacity-80">{a.stand}</span>}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-zinc-400">Tipp: mit der Maus über ein Abzeichen fahren, um zu sehen, wofür es das gibt.</p>
        </section>

        {/* Duell-Bilanz */}
        {fertige.length > 0 && (
          <section className="karte flex flex-col gap-2">
            <h2 className="abschnitt">Duell-Bilanz</h2>
            <p className="flex flex-wrap items-center gap-3 text-lg font-semibold">
              {mitglieder.map((m, i) => (
                <span key={m.id} className="flex items-center gap-2">
                  {i > 0 && <span className="text-zinc-300">:</span>}
                  <Avatar name={m.name} farbe={farbe.get(m.id)!} groesse={26} />
                  {siege.get(m.id) ?? 0}
                </span>
              ))}
            </p>
            <ul className="flex flex-col text-sm">
              {fertige.slice(0, 10).map((d) => {
                const a = vonDuell(d.id);
                const g = gewinner(d, a);
                return (
                  <li key={d.id}>
                    <Link href={`/duell/${d.id}`} className="flex items-center gap-3 border-b border-zinc-100 py-2 last:border-0 hover:text-accent-600 dark:border-zinc-800">
                      <span className="w-6 text-center">{g === user.id ? "🏆" : g ? "🥈" : "🤝"}</span>
                      <span className="min-w-0 flex-1 truncate">{d.titel}</span>
                      <span className="tabular-nums text-zinc-500">
                        {summe(a, ich.id)} : {summe(a, d.von === user.id ? d.gegen : d.von)}
                      </span>
                      <span className="hidden text-xs text-zinc-400 sm:inline">{fmtDatum(new Date(d.fertig_at ?? d.created_at))}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}

function Vergleich({ plaetze, farbe }: { plaetze: Platz[]; farbe: Map<string, string> }) {
  const zeilen: [string, (p: Platz) => number, (p: Platz) => string][] = [
    ["Fragen beantwortet", (p) => p.fragenWoche, (p) => p.fragenWoche.toLocaleString("de-DE")],
    ["Trefferquote", (p) => (p.fragenWoche >= 10 ? (p.quoteWoche ?? 0) : 0), (p) => (p.quoteWoche === null ? "–" : `${p.quoteWoche} %`)],
    ["Lernzeit", (p) => p.lernzeitWoche, (p) => (p.lernzeitWoche ? dauer(p.lernzeitWoche) : "–")],
    ["Serie", (p) => p.serie, (p) => (p.serie ? `🔥 ${p.serie}` : "–")],
    ["Bester Tag (Fragen)", (p) => p.besterTag, (p) => String(p.besterTag)],
    ["Fragen insgesamt", (p) => p.fragenGesamt, (p) => p.fragenGesamt.toLocaleString("de-DE")],
    ["Duellsiege", (p) => p.siege, (p) => String(p.siege)],
  ];
  return (
    <div className="karte overflow-x-auto !p-0">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-100 dark:border-zinc-800">
            <th className="p-3 text-left font-medium text-zinc-500" />
            {plaetze.map((p) => (
              <th key={p.mitglied.id} className="p-3 text-right font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: farbe.get(p.mitglied.id) }} />
                  {p.mitglied.ich ? "Du" : p.mitglied.name}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {zeilen.map(([titel, wert, text]) => {
            const vorn = fuehrend(plaetze, wert);
            return (
              <tr key={titel} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                <td className="p-3 text-zinc-500">{titel}</td>
                {plaetze.map((p) => (
                  <td key={p.mitglied.id} className={`p-3 text-right tabular-nums ${vorn.has(p.mitglied.id) && vorn.size < plaetze.length ? "font-bold text-emerald-600 dark:text-emerald-400" : ""}`}>
                    {text(p)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function WochenBalken({ plaetze, farbe }: { plaetze: Platz[]; farbe: Map<string, string> }) {
  const max = Math.max(1, ...plaetze.flatMap((p) => p.woche));
  const tage = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  return (
    <div className="karte">
      <p className="mb-3 text-sm font-medium">XP pro Tag</p>
      <div className="grid h-36 grid-cols-7 items-end gap-2">
        {tage.map((t, i) => (
          <div key={t} className="flex h-full flex-col items-center justify-end gap-1">
            <div className="flex h-full w-full items-end justify-center gap-0.5">
              {plaetze.map((p) => (
                <span
                  key={p.mitglied.id}
                  title={`${p.mitglied.ich ? "Du" : p.mitglied.name}: ${p.woche[i]} XP`}
                  className="w-full max-w-4 rounded-t-md transition-all"
                  style={{ height: `${(p.woche[i] / max) * 100}%`, minHeight: p.woche[i] ? 3 : 0, background: farbe.get(p.mitglied.id) }}
                />
              ))}
            </div>
            <span className="text-[11px] text-zinc-400">{t}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
