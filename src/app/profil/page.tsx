import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Avatar, NamensText, PERSONEN_FARBEN } from "@/components/Avatar";
import { LevelBalken } from "@/components/Spiel";
import { ProfilEditor } from "@/components/ProfilEditor";
import { NoteLoeschen, NotenEingabe, NotenTeilen } from "@/components/NotenEingabe";
import { requireUser } from "@/lib/supabase/server";
import { ladeSpielstand } from "@/lib/spielDaten";
import { anzeigeName } from "@/lib/lernen";
import { GESAMT_ECTS, ORIENTIERUNG_ECTS, alleSteckbriefe } from "@/lib/steckbrief";
import { dauer } from "@/lib/fortschritt";
import { plusTage } from "@/lib/zeit";
import { GEHEIME, GEHEIM_XP, MEILENSTEINE, meilensteinSkins } from "@/lib/geheim";
import { STUFEN, STUFEN_KLASSE, freischaltungen, profilBereinigen, shopWert, stufenName } from "@/lib/spiel";

export const dynamic = "force-dynamic";

const zahl = (n: number) => n.toLocaleString("de-DE");

export default async function ProfilSeite({ searchParams }: { searchParams: Promise<{ von?: string }> }) {
  const { von } = await searchParams;
  const { supabase, user } = await requireUser();
  if (!user) return null;
  // Spielstand und die eigenen Noten gleichzeitig laden (Noten werden nur auf dem eigenen Profil gezeigt)
  const [st, notenAbfrage, handAbfrage, einstAbfrage, anmAbfrage] = await Promise.all([
    ladeSpielstand(supabase, user.id),
    supabase.from("pruefungen").select("nummer, titel, note, ects, status").eq("user_id", user.id).not("note", "is", null),
    supabase.from("eigene_noten").select("id, titel, note, ects").eq("user_id", user.id).order("created_at"),
    supabase.from("user_settings").select("noten_teilen").eq("user_id", user.id).maybeSingle(),
    supabase.from("pruefungen").select("titel, beginn").eq("user_id", user.id).eq("angemeldet", true),
  ]);
  if (!st) {
    return (
      <>
        <Nav />
        <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10">
          <p className="karte text-sm text-zinc-500">Profil konnte gerade nicht geladen werden. Gleich nochmal versuchen.</p>
        </main>
      </>
    );
  }
  const idx = Math.max(0, st.mitglieder.findIndex((m) => m.id === (von ?? user.id)));
  const m = st.mitglieder[idx];
  const eigen = m.id === user.id;
  const p = st.plaetze.find((x) => x.mitglied.id === m.id)!;
  const lv = st.level.get(m.id)!;
  const farbe = PERSONEN_FARBEN[idx % PERSONEN_FARBEN.length];
  const pokale = st.pokale.get(m.id) ?? [];
  const gekauft = st.kaeufe.filter((k) => k.user_id === m.id).map((k) => k.artikel);
  const erreicht = { level: lv.level, abzeichen: p.abzeichen, pokale: pokale.length, gekauft };
  const geld = st.konten.get(m.id);
  const schutz = st.kaeufe.filter((k) => k.user_id === m.id && k.artikel === "schutz").length;
  const profil = profilBereinigen(st.profile.get(m.id) ?? {}, erreicht);
  const andere = st.mitglieder.filter((x) => x.id !== m.id);
  const hg = shopWert(profil.hintergrund);
  const geheimDa = new Set(st.ereignisse.filter((e) => e.user_id === m.id && e.schluessel.startsWith("geheim:")).map((e) => e.schluessel.slice(7)));

  // Noten nur für mich selbst (bleiben privat)
  const noten = eigen ? notenAbfrage.data : [];
  const schnitt = (noten ?? []).find((n) => /-K$/.test(n.nummer));
  const einzelnoten = (noten ?? []).filter((n) => /-P$/.test(n.nummer));

  // Noten von Hand (z. B. ohne Portal2-Sync)
  const hand = eigen ? handAbfrage.data : [];
  const einst = eigen ? einstAbfrage.data : null;
  const teilt = !!(einst as { noten_teilen?: boolean } | null)?.noten_teilen;
  const handNoten = (hand ?? []) as { id: string; titel: string; note: number; ects: number }[];
  type NotenZeile = { key: string; titel: string; note: number; ects: number; id?: string };
  const alleNoten: NotenZeile[] = [
    ...einzelnoten.map((n) => ({ key: n.nummer as string, titel: anzeigeName(n.titel as string), note: Number(n.note), ects: Number(n.ects ?? 0) })),
    ...handNoten.map((n) => ({ key: n.id, id: n.id, titel: n.titel, note: Number(n.note), ects: Number(n.ects) })),
  ];
  const bestanden = alleNoten.filter((n) => n.note <= 4);
  const ectsBestanden = bestanden.reduce((x, n) => x + n.ects, 0);
  // Portal2-Kontostand nehmen, wenn es keine Noten von Hand gibt; sonst selbst rechnen (nach ECTS gewichtet)
  const ectsDa = handNoten.length ? ectsBestanden : Number(schnitt?.ects ?? 0) || ectsBestanden;
  const schnittWert = !handNoten.length && schnitt ? Number(schnitt.note) : ectsBestanden ? Math.floor((bestanden.reduce((x, n) => x + n.note * n.ects, 0) / ectsBestanden) * 10) / 10 : null;

  // ECTS: diesen Semester angemeldete Klausuren (ohne schon bestandene)
  const anm = eigen ? anmAbfrage.data : [];
  const bestandenTitel = alleNoten.map((n) => n.titel);
  const geplant = alleSteckbriefe().flatMap((s) => {
    const p2 = (anm ?? []).find((a) => s.portal2.test(a.titel as string));
    if (!p2 || bestandenTitel.some((t) => s.portal2.test(t))) return [];
    return [{ name: s.code ? `${s.code} ${s.modul}` : s.modul, ects: s.ects, beginn: p2.beginn as string | null }];
  });
  const ectsGeplant = geplant.reduce((s, g) => s + g.ects, 0);

  // XP der letzten 14 Tage
  const tage = Array.from({ length: 14 }, (_, i) => plusTage(st.heute, i - 13));
  const xpTage = tage.map((t) => p.xpProTag.get(t) ?? 0);
  const maxXp = Math.max(1, ...xpTage);
  const quiz = st.quiz.filter((q) => q.user_id === m.id && q.fertig);
  const challengesGesamt = p.werte.challenges;
  const gruppen = [...new Set(p.abzeichen.map((a) => a.gruppe))];

  const kacheln: [string, string, string][] = [
    ["📝", "Fragen beantwortet", zahl(p.fragenGesamt)],
    ["🎯", "Trefferquote", p.quoteGesamt === null ? "–" : `${p.quoteGesamt} %`],
    ["⏱️", "Lernzeit", p.lernzeitGesamt ? dauer(p.lernzeitGesamt) : "–"],
    ["💯", "Bester Tag", `${zahl(p.besterTag)} Fragen`],
    ["🔥", "Serie (beste)", `${p.serie} (${p.besteSerie}) Tage`],
    ["⚔️", "Quizduelle", `${p.siege} Siege / ${p.werte.duelle} gespielt`],
    ["🧩", "Tages-Quiz", `${quiz.length}× gespielt · ${p.werte.quizPerfekt}× 3/3`],
    ["🏅", "Challenges", `${challengesGesamt} geschafft`],
    ["🐉", "Boss-Herzen", `${p.werte.bossHerzen} zerschlagen`],
    ["🦉", "Nachts gelernt", `${zahl(p.werte.nacht)} Fragen`],
    ["🪙", "Münzen frei", geld ? zahl(geld.frei) : "–"],
    ["🛡️", "Serien-Schutz", schutz ? `${schutz}× eingesetzt` : "noch nie"],
  ];

  return (
    <>
      <Nav />
      <main className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6 lg:py-10">
        <div className="flex flex-wrap gap-2 text-sm">
          <Link href="/duell" className="font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Duell & Rangliste</Link>
          {andere.map((a) => (
            <Link key={a.id} href={a.ich ? "/profil" : `/profil?von=${a.id}`} className="ml-auto font-medium text-accent-600 dark:text-accent-400">
              {a.ich ? "Mein Profil" : `${a.name}s Profil`} →
            </Link>
          ))}
        </div>

        {/* Kopf */}
        <section className="karte relative flex flex-wrap items-center gap-5 overflow-hidden !p-6" style={hg ? { background: hg } : undefined}>
          <span className="pointer-events-none absolute -top-6 -right-4 text-9xl opacity-10">{lv.emoji}</span>
          <Avatar name={m.name} farbe={farbe} groesse={84} profil={profil} />
          <div className={`min-w-0 flex-1 ${hg ? "rounded-xl bg-white/85 p-3 backdrop-blur dark:bg-zinc-900/80" : ""}`}>
            <h1 className="seitentitel">
              <NamensText name={m.name} profil={profil} />
            </h1>
            <p className="text-sm text-zinc-500">
              {profil.titel ?? `${lv.emoji} ${lv.titel}`}
              {pokale.map((s) => ` · 🏆 ${s.name}`).join("")}
            </p>
            <div className="mt-3 max-w-md">
              <LevelBalken lv={lv} farbe={farbe} />
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              {zahl(p.xpGesamt)} XP insgesamt · diese Woche {zahl(p.xpWoche)} XP
              {st.saison ? ` · Saison ${zahl(st.saison.punkte.get(m.id) ?? 0)} XP` : ""}
            </p>
          </div>
        </section>

        {/* Zahlen */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {kacheln.map(([e, t, w]) => (
            <div key={t} className="karte flex flex-col gap-0.5 !p-4">
              <span className="text-xl">{e}</span>
              <span className="text-lg font-bold tabular-nums leading-tight">{w}</span>
              <span className="text-xs text-zinc-500">{t}</span>
            </div>
          ))}
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* XP-Verlauf */}
          <section className="karte">
            <p className="mb-3 text-sm font-medium">XP der letzten 14 Tage</p>
            <div className="grid h-36 grid-cols-14 items-end gap-1" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
              {tage.map((t, i) => (
                <div key={t} className="flex h-full flex-col items-center justify-end gap-1">
                  <span title={`${xpTage[i]} XP`} className="w-full rounded-t-md" style={{ height: `${(xpTage[i] / maxXp) * 100}%`, minHeight: xpTage[i] ? 3 : 0, background: farbe }} />
                  <span className="text-[9px] text-zinc-400">{Number(t.slice(8))}.</span>
                </div>
              ))}
            </div>
          </section>

          {/* Fächer */}
          <section className="karte flex flex-col gap-2">
            <p className="text-sm font-medium">Was sitzt, je Fach</p>
            {st.faecher
              .filter((f) => f.fragen > 0)
              .map((f) => {
                const n = st.sitztFach.get(f.id)?.get(m.id) ?? 0;
                const pr = Math.round((n / f.fragen) * 100);
                return (
                  <div key={f.id} className="flex items-center gap-2 text-sm">
                    <span className="inline-block h-2 w-2 rounded-full" style={{ background: f.farbe }} />
                    <span className="w-24 truncate">{f.name}</span>
                    <span className="balken h-2 flex-1">
                      <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${pr}%`, background: f.farbe }} />
                    </span>
                    <span className="w-24 text-right text-xs tabular-nums text-zinc-500">
                      {n}/{f.fragen} · {pr} %
                    </span>
                  </div>
                );
              })}
          </section>
        </div>

        {/* Studium: ECTS-Leiste (nur eigene) */}
        {eigen && (
          <section className="karte flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="abschnitt">Studium</h2>
              <span className="text-sm text-zinc-500">
                <b className="text-zinc-900 dark:text-zinc-100">{ectsDa}</b> von {GESAMT_ECTS} ECTS · {Math.round((ectsDa / GESAMT_ECTS) * 1000) / 10} %
              </span>
            </div>
            <div className="relative">
              <div className="relative h-5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(ectsDa / GESAMT_ECTS) * 100}%`, background: farbe }} />
                <span
                  className="absolute inset-y-0 opacity-35"
                  style={{
                    left: `${(ectsDa / GESAMT_ECTS) * 100}%`,
                    width: `${(ectsGeplant / GESAMT_ECTS) * 100}%`,
                    background: `repeating-linear-gradient(45deg, ${farbe} 0 6px, transparent 6px 10px)`,
                  }}
                />
              </div>
              <span className="absolute -top-1 h-7 w-0.5 bg-amber-500" style={{ left: `${(ORIENTIERUNG_ECTS / GESAMT_ECTS) * 100}%` }} title="Orientierungsprüfung: 44 ECTS bis Ende 3. Semester" />
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: farbe }} />
                bestanden: {ectsDa} ECTS
              </span>
              {ectsGeplant > 0 && (
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full opacity-40" style={{ background: farbe }} />
                  diese Klausurenphase möglich: +{ectsGeplant} ECTS → {ectsDa + ectsGeplant} ({Math.round(((ectsDa + ectsGeplant) / GESAMT_ECTS) * 1000) / 10} %)
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-0.5 bg-amber-500" />
                Orientierungsprüfung: {ORIENTIERUNG_ECTS} ECTS bis Ende 3. Semester{ectsDa < ORIENTIERUNG_ECTS ? ` (noch ${ORIENTIERUNG_ECTS - ectsDa})` : " ✓"}
              </span>
            </div>
            {geplant.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {geplant.map((g) => (
                  <li key={g.name} className="chip !text-xs">
                    {g.name} · {g.ects} ECTS
                  </li>
                ))}
              </ul>
            )}
            {ectsDa === 0 && !geplant.length && <p className="text-xs text-zinc-400">Noch keine Noten und Anmeldungen aus Portal2. Sie kommen mit dem Sync.</p>}
          </section>
        )}

        {/* Noten (nur eigene) */}
        {eigen && (
          <section className="karte flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="abschnitt">Noten</h2>
              {andere.length > 0 && <NotenTeilen an={teilt} namen={andere.map((a) => a.name).join(" und ")} />}
              {schnittWert !== null && (
                <span className="text-sm text-zinc-500">
                  Schnitt <b className="text-zinc-900 dark:text-zinc-100">{schnittWert.toFixed(1).replace(".", ",")}</b> · {ectsDa} ECTS
                </span>
              )}
            </div>
            {alleNoten.length ? (
              <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
                {alleNoten.map((n) => (
                  <li key={n.key} className="flex items-center justify-between gap-2 py-2">
                    <span className="truncate">
                      {n.titel}
                      {n.id && <span className="ml-1.5 text-[10px] text-zinc-400">von Hand</span>}
                    </span>
                    <span className="flex shrink-0 items-center tabular-nums">
                      <b>{n.note.toFixed(1).replace(".", ",")}</b>
                      <span className="text-zinc-400"> · {n.ects.toLocaleString("de-DE")} ECTS</span>
                      {n.id && <NoteLoeschen id={n.id} />}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-zinc-500">Noch keine Noten. Sie kommen aus Portal2, oder du trägst sie unten selbst ein.</p>
            )}
            <NotenEingabe />
          </section>
        )}

        {/* Meilensteine + geheime Abzeichen */}
        <section className="grid gap-3 md:grid-cols-2">
          <div className="karte flex flex-col gap-3">
            <h2 className="abschnitt">🎖️ Meilensteine</h2>
            {MEILENSTEINE.map((ms) => {
              const da = lv.level >= ms.level;
              return (
                <div key={ms.level} className={`flex items-center gap-3 rounded-xl p-2 ${da ? "bg-emerald-50 dark:bg-emerald-500/10" : "opacity-60"}`}>
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-black ${da ? "bg-emerald-500 text-white" : "bg-zinc-200 text-zinc-500 dark:bg-zinc-700"}`}>{ms.level}</span>
                  <span className="min-w-0 flex-1 text-sm">
                    <b>Level {ms.level}</b>
                    <span className="block text-xs text-zinc-500">
                      {meilensteinSkins(ms.level)
                        .map((a) => `${a.emoji} ${a.name}`)
                        .join(" · ")}{" "}
                      · {ms.muenzen} 🪙
                    </span>
                  </span>
                  <span className="text-lg">{da ? "✓" : "🔒"}</span>
                </div>
              );
            })}
          </div>
          <div className="karte flex flex-col gap-3">
            <h2 className="abschnitt">🕵️ Geheime Abzeichen</h2>
            <div className="grid grid-cols-4 gap-2">
              {GEHEIME.map((g) => {
                const da = geheimDa.has(g.id);
                return da ? (
                  <div key={g.id} className="flex flex-col items-center gap-1 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 p-2 text-center text-white shadow-sm" title={g.text}>
                    <span className="text-2xl">{g.emoji}</span>
                    <span className="text-[10px] leading-tight font-bold">{g.name}</span>
                  </div>
                ) : (
                  <div key={g.id} className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-zinc-300 text-xl text-zinc-400 dark:border-zinc-700">
                    ?
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-zinc-500">
              {geheimDa.size} von {GEHEIME.length} gefunden. Was man dafür tun muss, verraten wir nicht. Jedes bringt {GEHEIM_XP} XP.
            </p>
          </div>
        </section>

        {/* Abzeichen im Detail */}
        <section className="karte flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="abschnitt">Abzeichen</h2>
            <span className="text-sm text-zinc-500">
              {p.abzeichen.reduce((s, a) => s + a.stufe, 0)}/{p.abzeichen.length * 5} Stufen
            </span>
          </div>
          {gruppen.map((g) => (
            <div key={g} className="flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">{g}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {p.abzeichen
                  .filter((a) => a.gruppe === g)
                  .map((a) => (
                    <div key={a.id} className="flex items-center gap-3 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/50">
                      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-2xl ${STUFEN_KLASSE[a.stufe]}`}>{a.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{stufenName(a.titel, a.stufe)}</p>
                        <p className="text-xs text-zinc-500">{a.naechstes === null ? "Höchste Stufe erreicht 💎" : `Nächste Stufe: ${a.text}`}</p>
                        <div className="mt-1.5 flex gap-1">
                          {a.stufen.map((s, i) => (
                            <span
                              key={i}
                              title={`${STUFEN[i]}: ${zahl(s)}`}
                              className={`relative h-1.5 flex-1 overflow-hidden rounded-full ${i < a.stufe ? "bg-amber-400" : "bg-zinc-200 dark:bg-zinc-700"}`}
                            >
                              {i === a.stufe && <span className="absolute inset-y-0 left-0 bg-amber-300" style={{ width: `${a.prozent}%` }} />}
                            </span>
                          ))}
                        </div>
                      </div>
                      <span className="shrink-0 text-right text-[11px] tabular-nums text-zinc-500">
                        {zahl(a.wert)}
                        {a.naechstes !== null && <span className="block text-zinc-400">/ {zahl(a.naechstes)}</span>}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </section>

        {eigen && <ProfilEditor name={m.name} start={profil} auswahl={freischaltungen(erreicht)} standardFarbe={farbe} />}
      </main>
    </>
  );
}
