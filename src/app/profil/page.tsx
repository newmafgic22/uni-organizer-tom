import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Avatar, PERSONEN_FARBEN } from "@/components/Avatar";
import { LevelBalken } from "@/components/Spiel";
import { ProfilEditor } from "@/components/ProfilEditor";
import { requireUser } from "@/lib/supabase/server";
import { ladeSpielstand } from "@/lib/spielDaten";
import { anzeigeName } from "@/lib/lernen";
import { dauer } from "@/lib/fortschritt";
import { plusTage } from "@/lib/zeit";
import { STUFEN, STUFEN_KLASSE, freischaltungen, profilBereinigen, stufenName } from "@/lib/spiel";

export const dynamic = "force-dynamic";

const zahl = (n: number) => n.toLocaleString("de-DE");

export default async function ProfilSeite({ searchParams }: { searchParams: Promise<{ von?: string }> }) {
  const { von } = await searchParams;
  const { supabase, user } = await requireUser();
  if (!user) return null;
  const st = await ladeSpielstand(supabase, user.id);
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
  const erreicht = { level: lv.level, abzeichen: p.abzeichen, pokale: pokale.length };
  const profil = profilBereinigen(st.profile.get(m.id) ?? {}, erreicht);
  const andere = st.mitglieder.filter((x) => x.id !== m.id);

  // Noten nur für mich selbst (bleiben privat)
  const { data: noten } = eigen ? await supabase.from("pruefungen").select("nummer, titel, note, ects, status").eq("user_id", user.id).not("note", "is", null) : { data: [] };
  const schnitt = (noten ?? []).find((n) => /-K$/.test(n.nummer));
  const einzelnoten = (noten ?? []).filter((n) => /-P$/.test(n.nummer));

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
        <section className="karte relative flex flex-wrap items-center gap-5 overflow-hidden !p-6">
          <span className="pointer-events-none absolute -top-6 -right-4 text-9xl opacity-10">{lv.emoji}</span>
          <Avatar name={m.name} farbe={farbe} groesse={84} profil={profil} />
          <div className="min-w-0 flex-1">
            <h1 className="seitentitel">{m.name}</h1>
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
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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

        {/* Noten (nur eigene) */}
        {eigen && (
          <section className="karte">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="abschnitt">Noten</h2>
              {schnitt && (
                <span className="text-sm text-zinc-500">
                  Schnitt <b className="text-zinc-900 dark:text-zinc-100">{Number(schnitt.note).toFixed(1).replace(".", ",")}</b> · {Number(schnitt.ects ?? 0)} ECTS
                </span>
              )}
            </div>
            {einzelnoten.length ? (
              <ul className="mt-2 divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
                {einzelnoten.map((n) => (
                  <li key={n.nummer} className="flex justify-between gap-2 py-2">
                    <span className="truncate">{anzeigeName(n.titel)}</span>
                    <span className="shrink-0 tabular-nums">
                      <b>{Number(n.note).toFixed(1).replace(".", ",")}</b>
                      {n.ects ? <span className="text-zinc-400"> · {Number(n.ects)} ECTS</span> : null}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-zinc-500">Noch keine Noten. Sobald Portal2 welche zeigt, stehen sie hier (nur für dich sichtbar).</p>
            )}
          </section>
        )}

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
