import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Avatar, NamensText, PERSONEN_FARBEN } from "@/components/Avatar";
import { DuellStarten, FragenDuellKnopf, type KursWahl } from "@/components/DuellStarten";
import { DuellKnoepfe } from "@/components/DuellKnoepfe";
import { Stupsen } from "@/components/Stupsen";
import { AbzeichenChip, BossKarte, ChallengeZeile, FeedListe, LevelBalken, type Person } from "@/components/Spiel";
import { requireUser } from "@/lib/supabase/server";
import { ladeLetzte } from "@/lib/gruppeDaten";
import { ladeSpielstand } from "@/lib/spielDaten";
import { fuehrend, lerntGerade, staerkenVon, zuletztText, type Platz } from "@/lib/gruppe";
import { eigenerStand, gewinner, summe, zufallsAuswahl } from "@/lib/duell";
import { anzeigeName, kurzTitel } from "@/lib/lernen";
import { dauer } from "@/lib/fortschritt";
import { fmtDatum } from "@/lib/zeit";
import { quizKaestchen } from "@/lib/spiel";
import { stickerVon } from "@/lib/shop";
import { SAMMEL_ITEMS, SELTENHEIT, album } from "@/lib/sammeln";
import { Gluecksrad } from "@/components/Gluecksrad";
import { aktiveEvents, endspurtFach } from "@/lib/events";
import { boxStatus } from "@/app/duell/boxActions";
import { Expedition } from "@/components/Expedition";
import { EXPEDITION } from "@/lib/expedition";
import { expeditionKarte } from "@/lib/expeditionKarte";
import { BOSSE } from "@/lib/spiel";

export const dynamic = "force-dynamic";

export default async function DuellSeite() {
  const { supabase, user } = await requireUser();
  if (!user) return null;
  const [st, letzte, notenRpc, teilenRpc, box] = await Promise.all([
    ladeSpielstand(supabase, user.id),
    ladeLetzte(supabase),
    supabase.rpc("gruppe_noten"),
    supabase.rpc("gruppe_noten_teilen"),
    boxStatus(),
  ]);
  const geteilteNoten = ((notenRpc.data ?? []) as { user_id: string; titel: string; note: number; ects: number }[]).map((n) => ({ ...n, note: Number(n.note), ects: Number(n.ects) }));
  const teilen = new Map(((teilenRpc.data ?? []) as { user_id: string; teilt: boolean }[]).map((t) => [t.user_id, t.teilt]));
  const mitglieder = st?.mitglieder ?? [];

  if (!st || mitglieder.length < 2) {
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
  const personen: Person[] = mitglieder.map((m) => ({ m, farbe: farbe.get(m.id)!, profil: st.profile.get(m.id) }));
  const profil = (id: string) => st.profile.get(id);
  const ich = mitglieder.find((m) => m.ich)!;
  const andere = mitglieder.filter((m) => !m.ich);
  const { duelle, duellAntworten: antworten, siege, plaetze } = st;
  const vonDuell = (id: string) => antworten.filter((a) => a.duell_id === id);
  const fertige = duelle.filter((d) => d.status === "fertig");
  const laufende = duelle.filter((d) => d.status === "laeuft" || (d.status === "offen" && Date.now() - Date.parse(d.created_at) < 30 * 60000));

  // Kurse fürs Duell-Starten
  const kurse: KursWahl[] = st.faecher.map((f) => ({
    id: f.id,
    name: f.name,
    farbe: f.farbe,
    themen: st.themen.filter((t) => st.gruppeVon.get(t.course_id) === f.id).map((t) => ({ id: t.id, titel: kurzTitel(t.titel), fragen: t.katalog_anzahl ?? 0 })),
  }));
  const themaIds = new Set(st.themen.map((t) => t.id));
  const sortiert = [...plaetze].sort((a, b) => b.xpWoche - a.xpWoche);
  const quizHeute = (id: string) => st.quiz.find((q) => q.user_id === id && q.tag === st.heute && q.fertig);
  const ichQuiz = quizHeute(user.id);
  const meineCh = st.challenges.proPerson.get(user.id) ?? [];
  const saison = st.saison;
  const sticker = stickerVon(st.kaeufe, user.id);
  const endspurtId = endspurtFach(st.heute, st.faecher.filter((f) => f.klausur).map((f) => ({ id: f.id, tag: f.klausur! })));
  const endspurtName = st.faecher.find((f) => f.id === endspurtId)?.name;
  const albumIch = album(st.funde, user.id);
  const wt = new Date(`${st.heute}T12:00:00Z`).getUTCDay();
  const rueckblickNeu = wt === 0 || wt === 1;
  const saisonListe = saison ? [...mitglieder].sort((a, b) => (saison.punkte.get(b.id) ?? 0) - (saison.punkte.get(a.id) ?? 0)) : [];

  return (
    <>
      <Nav />
      <main className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6 lg:py-10">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="seitentitel">Duell & Rangliste</h1>
            <p className="mt-1 text-sm text-zinc-500">Wer lernt mehr, wer weiß mehr? Die Wochenwertung startet jeden Montag neu.</p>
          </div>
          <Link href="/shop" className="knopf-2 !py-1.5">
            🪙 <b className="tabular-nums">{st.konten.get(user.id)?.frei ?? 0}</b> Münzen · Shop
          </Link>
          <Link href="/profil" className="knopf-2 !py-1.5">
            <Avatar name={ich.name} farbe={farbe.get(ich.id)!} groesse={22} profil={profil(ich.id)} /> Mein Profil
          </Link>
          <Link href="/lernen/simulation/vergleich" className="knopf-2 !py-1.5">
            Simulations-Duell
          </Link>
        </header>

        {/* Laufende Events */}
        {aktiveEvents(st.heute).length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {aktiveEvents(st.heute).map((ev) => {
              const inhalt = (
                <>
                  <span className="text-3xl">{ev.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <b className="block">
                      Event: {ev.name} <span className="text-xs font-medium opacity-80">bis {ev.ende.slice(8)}.{ev.ende.slice(5, 7)}.</span>
                    </b>
                    <span className="block text-sm opacity-90">
                      {ev.id.startsWith("endspurt") && endspurtName ? `Heute zählt ${endspurtName} doppelt (×2 XP), eure nächste Klausur.` : ev.text}
                    </span>
                  </span>
                </>
              );
              const cls = `flex items-center gap-3 rounded-2xl bg-gradient-to-r p-4 text-white shadow-sm ${ev.farbe}`;
              return ev.link ? (
                <Link key={ev.id} href={ev.link} className={`${cls} transition hover:brightness-110`}>
                  {inhalt}
                </Link>
              ) : (
                <div key={ev.id} className={cls}>
                  {inhalt}
                </div>
              );
            })}
          </div>
        )}

        {/* Wer ist gerade da? + Anstupsen */}
        <div className="flex flex-wrap items-center gap-2">
          {mitglieder.map((m) => (
            <span key={m.id} className="chip !gap-2 !py-1 !pl-1 !pr-3">
              <Avatar name={m.name} farbe={farbe.get(m.id)!} groesse={22} online={lerntGerade(m.zuletzt)} profil={profil(m.id)} />
              {m.ich ? "Du" : m.name}: {lerntGerade(m.zuletzt) ? "lernt gerade" : `zuletzt ${zuletztText(m.zuletzt)}`}
            </span>
          ))}
          {andere.map((m) => (
            <Stupsen key={m.id} an={m.id} name={m.name} sticker={sticker} />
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
                    {(!!d.einsatz || d.wette) && (
                      <p className="text-sm font-medium text-amber-700 dark:text-amber-300">🎲 Wette: {[d.einsatz ? `${d.einsatz} 🪙` : "", d.wette ?? ""].filter(Boolean).join(" + ")}</p>
                    )}
                  </div>
                  <DuellKnoepfe id={d.id} einladung={einladung} meins={d.von === user.id} spielen={meinStand < d.fragen.length || d.modus === "live"} />
                </div>
              );
            })}
          </section>
        )}

        {/* Tages-Quiz + Level */}
        <div className="grid gap-3 lg:grid-cols-5">
          <Link href="/duell/tagesquiz" className={`karte karte-link flex flex-col gap-2 lg:col-span-2 ${ichQuiz ? "" : "ring-2 ring-accent-400"}`}>
            <div className="flex items-center gap-2">
              <span className="text-2xl">🧩</span>
              <p className="font-semibold">Tages-Quiz</p>
              {(st.quizSerie.get(user.id) ?? 0) > 1 && <span className="chip ml-auto !text-[11px]">🔥 {st.quizSerie.get(user.id)} Tage</span>}
            </div>
            <p className="text-sm text-zinc-500">{ichQuiz ? "Heute gespielt. Morgen gibt es 3 neue Fragen." : "3 Fragen, für euch gleich, ein Versuch. Bis zu 80 XP."}</p>
            <div className="mt-auto flex flex-col gap-1">
              {mitglieder.map((m) => {
                const q = quizHeute(m.id);
                return (
                  <p key={m.id} className="flex items-center gap-2 text-sm">
                    <Avatar name={m.name} farbe={farbe.get(m.id)!} groesse={20} profil={profil(m.id)} />
                    <span className="w-10 truncate text-zinc-500">{m.ich ? "Du" : m.name}</span>
                    {q ? (ichQuiz || m.ich ? <span className="tracking-wider">{quizKaestchen(q.antworten)}</span> : <span className="text-zinc-500">hat gespielt 👀</span>) : <span className="text-zinc-400">noch offen</span>}
                  </p>
                );
              })}
            </div>
            {!ichQuiz && <span className="knopf mt-1 self-start">Jetzt spielen</span>}
          </Link>
          <section className="karte flex flex-col gap-4 lg:col-span-3">
            <h2 className="abschnitt">Level</h2>
            {plaetze.map((p) => (
              <div key={p.mitglied.id} className="flex items-center gap-3">
                <Avatar name={p.mitglied.name} farbe={farbe.get(p.mitglied.id)!} groesse={40} profil={profil(p.mitglied.id)} />
                <div className="min-w-0 flex-1">
                  <p className="mb-0.5 text-xs font-medium text-zinc-500">
                    {p.mitglied.ich ? "Du" : p.mitglied.name} · {p.xpGesamt.toLocaleString("de-DE")} XP gesamt{profil(p.mitglied.id)?.titel ? ` · ${profil(p.mitglied.id)!.titel}` : ""}
                  </p>
                  <LevelBalken lv={st.level.get(p.mitglied.id)!} farbe={farbe.get(p.mitglied.id)} klein={!p.mitglied.ich} />
                </div>
              </div>
            ))}
          </section>
        </div>

        {/* Tagesbox, Sammelalbum, Wochen-Rückblick */}
        <div className="grid gap-3 md:grid-cols-3">
          {box && <Gluecksrad start={box} />}
          <Link href="/duell/album" className="karte karte-link flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="abschnitt">📒 Sammelalbum</h2>
              <span className="chip !text-[11px]">
                {albumIch.size}/{SAMMEL_ITEMS.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SAMMEL_ITEMS.filter((x) => albumIch.has(x.id))
                .slice(-10)
                .map((x) => (
                  <span key={x.id} className="grid h-10 w-10 place-items-center rounded-lg text-2xl" style={{ background: `${SELTENHEIT[x.seltenheit].farbe}33` }} title={x.name}>
                    {x.emoji}
                  </span>
                ))}
              {!albumIch.size && <span className="text-sm text-zinc-500">Noch leer. Jede richtige Antwort kann eine Karte aus dem Fach bringen.</span>}
            </div>
            <p className="mt-auto text-xs text-zinc-500">
              {andere.map((m) => `${m.name}: ${album(st.funde, m.id).size}`).join(" · ")}
            </p>
          </Link>
          <Link href="/duell/rueckblick" className={`karte karte-link flex flex-col gap-2 overflow-hidden ${rueckblickNeu ? "bg-gradient-to-br from-indigo-600 to-fuchsia-600 !text-white" : ""}`}>
            <h2 className={`abschnitt ${rueckblickNeu ? "!text-white/80" : ""}`}>📼 Deine Woche</h2>
            <p className="text-2xl font-black leading-tight">{rueckblickNeu ? "Dein Rückblick ist da!" : "Wochen-Rückblick"}</p>
            <p className={`text-sm ${rueckblickNeu ? "text-white/85" : "text-zinc-500"}`}>Fragen, Trefferquote, stärkster Tag, Combo-Rekord und wer vorne lag. Neu jeden Sonntag.</p>
            <span className={`mt-auto self-start ${rueckblickNeu ? "rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-zinc-900" : "knopf-2"}`}>Ansehen ▶</span>
          </Link>
        </div>

        {/* Saison-Pokal */}
        {saison && (
          <section className="karte relative flex flex-col gap-3 overflow-hidden bg-gradient-to-br from-amber-50 to-white dark:from-amber-500/10 dark:to-zinc-900">
            <span className="pointer-events-none absolute -top-4 -right-2 text-8xl opacity-15">🏆</span>
            <div className="flex flex-wrap items-baseline gap-x-3">
              <h2 className="abschnitt">🏆 {saison.saison.name}</h2>
              <span className="text-sm text-zinc-500">
                bis {new Date(`${saison.saison.ende}T12:00:00Z`).toLocaleDateString("de-DE", { day: "numeric", month: "long" })} · {saison.tageRest === 0 ? "letzter Tag!" : `noch ${saison.tageRest} ${saison.tageRest === 1 ? "Tag" : "Tage"}`}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {saisonListe.map((m, i) => {
                const pkt = saison.punkte.get(m.id) ?? 0;
                const max = Math.max(1, ...saison.punkte.values());
                return (
                  <div key={m.id} className="flex items-center gap-3">
                    <span className="w-6 text-center text-lg">{pkt > 0 ? (i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉") : ""}</span>
                    <Avatar name={m.name} farbe={farbe.get(m.id)!} groesse={28} profil={profil(m.id)} />
                    <span className="w-14 truncate text-sm font-medium">{m.ich ? "Du" : m.name}</span>
                    <span className="balken h-3 flex-1">
                      <span className="absolute inset-y-0 left-0 rounded-full transition-all" style={{ width: `${(pkt / max) * 100}%`, background: farbe.get(m.id) }} />
                    </span>
                    <span className="w-20 text-right text-sm font-bold tabular-nums">{pkt.toLocaleString("de-DE")} XP</span>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-zinc-500">Alle XP der Klausurenphase zählen (Fragen, Challenges, Tages-Quiz, Boss-Herzen). Wer am Ende vorn liegt, bekommt den Pokal fürs Profil und den Champion-Rahmen.</p>
          </section>
        )}

        {/* Team-Expedition (läuft neben den Bossen, die Bosse bleiben wie sie sind) */}
        {(st.expedition.aktiv || (st.expedition.vorbei && st.expedition.schritte > 0)) &&
          (() => {
            const ex = st.expedition;
            const BOSS_ART = [
              { id: "drache", farbe: "#f97316" },
              { id: "hydra", farbe: "#22c55e" },
              { id: "golem", farbe: "#a78bfa" },
              { id: "kraken", farbe: "#38bdf8" },
              { id: "titan", farbe: "#fbbf24" },
            ];
            const karte = expeditionKarte({ schritte: ex.schritte, etappen: EXPEDITION.etappen, bosse: BOSS_ART }) as {
              svg: string;
              breite: number;
              hoehe: number;
              weg: [number, number][];
              etappen: [number, number][];
              bosse: [number, number][];
              position: number;
            };
            const bosse = BOSS_ART.map((a, i) => {
              const b = st.bosse.find((x) => BOSSE[i].passt.test(x.fach.name));
              return {
                ...a,
                name: BOSSE[i].name,
                fach: b?.fach.name ?? "",
                datum: b?.fach.klausur ? `${b.fach.klausur.slice(8)}.${b.fach.klausur.slice(5, 7)}.` : "",
                herzen: b ? 5 - b.stand.herzenWeg : 0,
                besiegt: !!b?.stand.besiegt,
                href: b ? `/duell/boss/${b.fach.id}` : null,
              };
            });
            return (
              <Expedition
                svg={karte.svg}
                breite={karte.breite}
                hoehe={karte.hoehe}
                weg={karte.weg}
                etappenPunkte={karte.etappen}
                bossPunkte={karte.bosse}
                position={karte.position}
                schritte={ex.schritte}
                ziel={ex.ziel}
                erreicht={ex.erreicht}
                tageRest={ex.tageRest}
                vorbei={ex.vorbei}
                steilhang={ex.steilhang ? (st.faecher.find((f) => f.id === ex.steilhang)?.name ?? null) : null}
                personen={mitglieder.map((m) => ({ id: m.id, name: m.name, farbe: farbe.get(m.id)!, schritte: ex.proPerson.get(m.id) ?? 0, heute: ex.heute.get(m.id) ?? 0 }))}
                etappen={EXPEDITION.etappen.map(({ nr, name, bei, lohn, art }) => ({ nr, name, bei, lohn, art }))}
                bosse={bosse}
              />
            );
          })()}

        {/* Klausur-Bosse */}
        {st.bosse.length > 0 && (
          <section className="flex flex-col gap-3">
            <div>
              <h2 className="abschnitt">Klausur-Bosse</h2>
              <p className="text-sm text-zinc-500">
                Jede Klausur ist ein Boss, den ihr zusammen schlagt. Jede Frage, die bei einem von euch sitzt, ist ein Treffer. Vergesst ihr etwas, heilt er sich. Bei 75 % ist er besiegt, jedes der 5 Herzen bringt euch beiden 100 XP.
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {st.bosse.map((b) => (
                <BossKarte key={b.fach.id} b={b} personen={personen} ichId={user.id} />
              ))}
            </div>
          </section>
        )}

        {/* Wochen-Challenges */}
        <section className="karte flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="abschnitt">Wochen-Challenges</h2>
            <span className="text-xs text-zinc-400">neue Challenges jeden Montag · Ziele wachsen mit eurem Tempo</span>
          </div>
          <div className="flex flex-col gap-2">
            {meineCh.map((c) => (
              <ChallengeZeile key={c.id} c={c} />
            ))}
          </div>
          <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-zinc-400">Team-Challenge (XP für euch beide)</p>
          <ChallengeZeile c={st.challenges.team} />
          {andere.map((m) => {
            const seine = st.challenges.proPerson.get(m.id) ?? [];
            return (
              <p key={m.id} className="text-xs text-zinc-500">
                {m.name}: {seine.filter((c) => c.geschafft).length}/{seine.length} geschafft
              </p>
            );
          })}
        </section>

        <DuellStarten gegner={andere.map((m) => ({ id: m.id, name: m.name }))} kurse={kurse} muenzen={st.konten.get(user.id)?.frei ?? 0} />

        {/* Wochen-Rangliste */}
        <section className="flex flex-col gap-3">
          <h2 className="abschnitt">Diese Woche</h2>
          <div className={`grid gap-3 ${sortiert.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            {sortiert.map((p, i) => (
              <div key={p.mitglied.id} className={`karte relative flex items-center gap-4 overflow-hidden ${i === 0 && p.xpWoche > 0 ? "ring-2 ring-amber-400" : ""}`}>
                <span className="absolute top-3 right-4 text-3xl font-black text-zinc-100 dark:text-zinc-800">#{i + 1}</span>
                <span className="relative">
                  <Avatar name={p.mitglied.name} farbe={farbe.get(p.mitglied.id)!} groesse={56} online={lerntGerade(p.mitglied.zuletzt)} profil={profil(p.mitglied.id)} />
                  {i === 0 && p.xpWoche > 0 && <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-2xl">👑</span>}
                </span>
                <div className="relative min-w-0">
                  <p className="font-semibold">
                    <NamensText name={p.mitglied.name} profil={profil(p.mitglied.id)} />
                    {p.mitglied.ich ? " (du)" : ""}
                  </p>
                  <p className="text-3xl font-bold tabular-nums tracking-tight">
                    {p.xpWoche.toLocaleString("de-DE")} <span className="text-base font-semibold text-zinc-400">XP</span>
                  </p>
                  <p className="text-xs text-zinc-500">
                    Lvl {st.level.get(p.mitglied.id)?.level} · {p.bonusWoche > 0 ? `davon ${p.bonusWoche} Bonus · ` : ""}
                    {p.serie > 0 ? `🔥 ${p.serie} ${p.serie === 1 ? "Tag" : "Tage"} · ` : ""}
                    {p.siege} {p.siege === 1 ? "Duellsieg" : "Duellsiege"}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <Vergleich plaetze={plaetze} farbe={farbe} />
          <WochenBalken plaetze={plaetze} farbe={farbe} />
          <p className="text-xs text-zinc-400">XP: gewusst 10, teilweise 5, nicht gewusst 2 (Fleiß zählt auch). Dazu Bonus-XP aus Challenges, Tages-Quiz und Boss-Herzen. Quizduell-Antworten zählen mit.</p>
        </section>

        {/* Aktivitäts-Feed */}
        <section className="karte flex flex-col gap-3">
          <h2 className="abschnitt">Was bei euch los war</h2>
          <FeedListe eintraege={st.feed.slice(0, 30)} personen={personen} />
        </section>

        {/* Wer weiß mehr – je Fach */}
        {st.faecher.some((f) => f.fragen > 0) && (
          <section className="karte flex flex-col gap-3">
            <h2 className="abschnitt">Wer weiß mehr? (Fragen, die sitzen)</h2>
            {st.faecher
              .filter((f) => f.fragen > 0)
              .map((f) => (
                <div key={f.id} className="flex flex-col gap-1">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <span className="inline-block h-2 w-2 rounded-full" style={{ background: f.farbe }} />
                    {f.name} <span className="text-xs font-normal text-zinc-400">· {f.fragen} Fragen</span>
                  </p>
                  {mitglieder.map((m) => {
                    const pr = Math.round(((st.sitztFach.get(f.id)?.get(m.id) ?? 0) / f.fragen) * 100);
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

        {/* Notenvergleich (nur freigegebene Noten) */}
        {[...teilen.values()].some(Boolean) && <NotenVergleich personen={personen} noten={geteilteNoten} teilen={teilen} />}

        {/* Abzeichen */}
        <section className="karte flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="abschnitt">Abzeichen</h2>
            <span className="text-xs text-zinc-400">jedes in 5 Stufen: Bronze, Silber, Gold, Platin, Diamant</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {plaetze.map((p) => (
              <div key={p.mitglied.id}>
                <p className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  <Avatar name={p.mitglied.name} farbe={farbe.get(p.mitglied.id)!} groesse={22} profil={profil(p.mitglied.id)} />
                  {p.mitglied.ich ? "Du" : p.mitglied.name} · {p.abzeichen.reduce((s, a) => s + a.stufe, 0)}/{p.abzeichen.length * 5} Stufen
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[...p.abzeichen]
                    .sort((a, b) => b.stufe - a.stufe || b.prozent - a.prozent)
                    .map((a) => (
                      <AbzeichenChip key={a.id} a={a} />
                    ))}
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-zinc-400">Tipp: mit der Maus über ein Abzeichen fahren, um alle Stufen zu sehen. Alles im Detail auf deiner Profilseite.</p>
        </section>

        {/* Duell-Bilanz */}
        {fertige.length > 0 && (
          <section className="karte flex flex-col gap-2">
            <h2 className="abschnitt">Duell-Bilanz</h2>
            <p className="flex flex-wrap items-center gap-3 text-lg font-semibold">
              {mitglieder.map((m, i) => (
                <span key={m.id} className="flex items-center gap-2">
                  {i > 0 && <span className="text-zinc-300">:</span>}
                  <Avatar name={m.name} farbe={farbe.get(m.id)!} groesse={26} profil={profil(m.id)} />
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

function NotenVergleich({ personen, noten, teilen }: { personen: Person[]; noten: { user_id: string; titel: string; note: number; ects: number }[]; teilen: Map<string, boolean> }) {
  const schluessel = (t: string) => anzeigeName(t).toLowerCase().replace(/[^a-zäöüß0-9]+/g, " ").trim();
  const faecher = new Map<string, string>();
  for (const n of noten) if (!faecher.has(schluessel(n.titel))) faecher.set(schluessel(n.titel), anzeigeName(n.titel));
  const note = (uid: string, k: string) => noten.find((n) => n.user_id === uid && schluessel(n.titel) === k);
  const schnitt = (uid: string) => {
    const b = noten.filter((n) => n.user_id === uid && n.note <= 4);
    const e = b.reduce((x, n) => x + n.ects, 0);
    return { ects: e, schnitt: e ? Math.floor((b.reduce((x, n) => x + n.note * n.ects, 0) / e) * 10) / 10 : null };
  };
  const fmt = (n: number) => n.toFixed(1).replace(".", ",");
  return (
    <section className="karte flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="abschnitt">Notenvergleich</h2>
        <span className="text-xs text-zinc-400">nur Noten, die jemand im Profil freigegeben hat</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-800">
              <th className="p-2 text-left font-medium text-zinc-500">Fach</th>
              {personen.map((p) => (
                <th key={p.m.id} className="p-2 text-right font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <Avatar name={p.m.name} farbe={p.farbe} groesse={20} profil={p.profil} />
                    {p.m.ich ? "Du" : p.m.name}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...faecher].map(([k, name]) => {
              const werte = personen.map((p) => note(p.m.id, k)?.note).filter((x): x is number => x !== undefined);
              const beste = werte.length > 1 ? Math.min(...werte) : null;
              return (
                <tr key={k} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                  <td className="p-2">{name}</td>
                  {personen.map((p) => {
                    const n = note(p.m.id, k);
                    return (
                      <td key={p.m.id} className={`p-2 text-right tabular-nums ${n && beste !== null && n.note === beste && werte.some((w) => w !== beste) ? "font-bold text-emerald-600 dark:text-emerald-400" : ""}`}>
                        {!teilen.get(p.m.id) ? "🔒" : n ? fmt(n.note) : "–"}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            <tr className="bg-zinc-50 font-semibold dark:bg-zinc-800/50">
              <td className="p-2">Schnitt · ECTS</td>
              {personen.map((p) => {
                const s = schnitt(p.m.id);
                return (
                  <td key={p.m.id} className="p-2 text-right tabular-nums">
                    {!teilen.get(p.m.id) ? "🔒" : s.schnitt === null ? "–" : `${fmt(s.schnitt)} · ${s.ects}`}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
      {personen.some((p) => !teilen.get(p.m.id)) && (
        <p className="text-xs text-zinc-500">
          🔒 = nicht freigegeben. {personen.find((p) => p.m.ich && !teilen.get(p.m.id)) ? "Deine Noten kannst du im Profil unter „Noten“ freigeben." : ""}
        </p>
      )}
    </section>
  );
}
