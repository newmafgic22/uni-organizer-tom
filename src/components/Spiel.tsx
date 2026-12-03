// Anzeige-Bausteine für Gamification (ohne Zustand, laufen auf dem Server)
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { HERZEN, STUFEN, STUFEN_KLASSE, bossLaune, stufenName, type Challenge, type Level, type Profil, type StufenAbzeichen } from "@/lib/spiel";
import type { Boss, FeedEintrag } from "@/lib/spielDaten";
import type { Mitglied } from "@/lib/gruppe";
import { fmtTagKurz } from "@/lib/zeit";

export type Person = { m: Mitglied; farbe: string; profil?: Profil };

const zahl = (n: number) => n.toLocaleString("de-DE");

export function LevelBalken({ lv, farbe = "var(--color-accent-500)", klein = false }: { lv: Level; farbe?: string; klein?: boolean }) {
  return (
    <div className="flex flex-col gap-1">
      <div className={`flex items-baseline justify-between gap-2 ${klein ? "text-xs" : "text-sm"}`}>
        <span className="font-semibold">
          Level {lv.level} <span className="font-normal text-zinc-500">· {lv.emoji} {lv.titel}</span>
        </span>
        <span className="shrink-0 tabular-nums text-xs text-zinc-400">
          {zahl(lv.xp - lv.ab)}/{zahl(lv.bis - lv.ab)} XP
        </span>
      </div>
      <span className={`balken ${klein ? "h-1.5" : "h-2.5"}`}>
        <span className="absolute inset-y-0 left-0 rounded-full transition-all" style={{ width: `${lv.prozent}%`, background: farbe }} />
      </span>
      {!klein && lv.naechsterTitel && (
        <p className="text-xs text-zinc-400">
          Nächster Titel ab Level {lv.naechsterTitel.ab}: {lv.naechsterTitel.emoji} {lv.naechsterTitel.titel}
        </p>
      )}
    </div>
  );
}

export function AbzeichenChip({ a, mitStand = true }: { a: StufenAbzeichen; mitStand?: boolean }) {
  return (
    <span
      title={`${a.naechstes === null ? "Höchste Stufe! " : ""}${a.stufe ? `Stufen: ${a.stufen.map((s, i) => `${STUFEN[i]} ${zahl(s)}`).join(" · ")}. ` : ""}${a.naechstes !== null ? `Nächste Stufe: ${a.text}` : a.text}`}
      className={`chip !py-1 ${STUFEN_KLASSE[a.stufe]}`}
    >
      {a.emoji} {stufenName(a.titel, a.stufe)}
      {mitStand && a.naechstes !== null && (
        <span className="text-[10px] font-normal tabular-nums opacity-80">
          {zahl(a.wert)}/{zahl(a.naechstes)}
        </span>
      )}
    </span>
  );
}

export function ChallengeZeile({ c }: { c: Challenge }) {
  const pr = Math.min(100, Math.floor((c.wert / Math.max(1, c.ziel)) * 100));
  return (
    <div className={`flex items-center gap-3 rounded-xl p-2.5 ${c.geschafft ? "bg-emerald-50 dark:bg-emerald-500/10" : "bg-zinc-50 dark:bg-zinc-800/50"}`}>
      <span className="text-xl">{c.geschafft ? "✅" : c.emoji}</span>
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium ${c.geschafft ? "text-emerald-800 dark:text-emerald-300" : ""}`}>{c.titel}</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="balken h-1.5 flex-1">
            <span className={`absolute inset-y-0 left-0 rounded-full ${c.geschafft ? "bg-emerald-500" : "bg-accent-500"}`} style={{ width: `${pr}%` }} />
          </span>
          <span className="shrink-0 text-[11px] tabular-nums text-zinc-500">{c.stand}</span>
        </div>
      </div>
      <span className={`chip shrink-0 !text-[11px] ${c.geschafft ? "!bg-emerald-100 !text-emerald-800 dark:!bg-emerald-500/20 dark:!text-emerald-200" : ""}`}>+{c.xp} XP</span>
    </div>
  );
}

export function BossKarte({ b, personen, ichId }: { b: Boss; personen: Person[]; ichId: string }) {
  const s = b.stand;
  const gesamt = Math.max(1, s.noetig);
  const heuteGesamt = [...s.heute.values()].reduce((a, x) => a + x, 0);
  const mvp = [...s.proPerson].sort((a, c) => c[1] - a[1])[0];
  const mvpName = mvp && mvp[1] > 0 ? personen.find((p) => p.m.id === mvp[0]) : null;
  return (
    <div className={`karte relative flex flex-col gap-3 overflow-hidden ${s.besiegt ? "ring-2 ring-emerald-400" : ""}`}>
      <div className="flex items-start gap-3">
        <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-4xl ${s.besiegt ? "grayscale" : "boss-atmen"}`} style={{ background: `${b.fach.farbe}22` }}>
          {s.besiegt ? "☠️" : b.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wide" style={{ color: b.fach.farbe }}>
            {b.fach.name} · {s.tage === 0 ? "Klausur heute!" : s.tage === 1 ? "Klausur morgen" : `noch ${s.tage} Tage`}
          </p>
          <p className="font-semibold">{b.name}</p>
          <p className="text-xs text-zinc-500">{b.spruch}</p>
        </div>
        <span className="chip shrink-0 !text-[11px]">{bossLaune(s)}</span>
      </div>
      {/* Herzen */}
      <div className="flex items-center gap-1 text-lg" title="Bei 15, 30, 45, 60 und 75 % sitzender Fragen ist je ein Herz weg. Jedes Herz bringt euch beiden 100 XP.">
        {HERZEN.map((h, i) => (
          <span key={h} className={i < s.herzenWeg ? "opacity-30 grayscale" : ""}>
            {i < s.herzenWeg ? "🖤" : "❤️"}
          </span>
        ))}
        <span className="ml-auto text-xs tabular-nums text-zinc-500">
          {zahl(s.hp)} HP übrig · {s.prozent.toLocaleString("de-DE")} % sitzen
        </span>
      </div>
      {/* Lebensbalken: Treffer je Person */}
      <div className="relative h-4 overflow-hidden rounded-full bg-red-100 dark:bg-red-500/15">
        <span className="absolute inset-y-0 right-0 bg-gradient-to-r from-red-400 to-red-600" style={{ width: `${(s.hp / gesamt) * 100}%` }} />
        <span className="absolute inset-y-0 left-0 flex">
          {personen.map((p) => (
            <span key={p.m.id} style={{ width: `${((s.proPerson.get(p.m.id) ?? 0) / gesamt) * 100}%`, background: p.farbe, opacity: 0.85 }} title={`${p.m.ich ? "Du" : p.m.name}: ${s.proPerson.get(p.m.id) ?? 0} Treffer`} />
          ))}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
        {personen.map((p) => (
          <span key={p.m.id} className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full" style={{ background: p.farbe }} />
            {p.m.ich ? "Du" : p.m.name}: {zahl(s.proPerson.get(p.m.id) ?? 0)} Treffer{(s.heute.get(p.m.id) ?? 0) > 0 ? ` (heute +${s.heute.get(p.m.id)})` : ""}
          </span>
        ))}
        {mvpName && <span>🏅 meister Schaden: {mvpName.m.id === ichId ? "du" : mvpName.m.name}</span>}
      </div>
      {!s.besiegt && (
        <p className="rounded-xl bg-zinc-50 px-3 py-2 text-sm dark:bg-zinc-800/50">
          {heuteGesamt > 0 ? `Heute schon ${heuteGesamt} Treffer. ` : ""}
          Um ihn bis zur Klausur zu besiegen, braucht ihr zusammen <b>{zahl(s.proTag)} Treffer pro Tag</b>.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {!s.besiegt && (
          <Link href={`/duell/boss/${b.fach.id}`} className="knopf">
            ⚔️ Angreifen
          </Link>
        )}
        <Link href={`/lernen/fach/${b.fach.id}`} className="knopf-2">
          Zum Fach
        </Link>
      </div>
    </div>
  );
}

export function FeedListe({ eintraege, personen }: { eintraege: FeedEintrag[]; personen: Person[] }) {
  if (!eintraege.length) return <p className="text-sm text-zinc-500">Noch nichts passiert. Legt los! 🚀</p>;
  const tage = [...new Set(eintraege.map((e) => e.tag))];
  return (
    <div className="flex flex-col gap-3">
      {tage.map((t) => (
        <div key={t} className="flex flex-col gap-1">
          <p className="text-xs font-semibold text-zinc-400">{fmtTagKurz(t)}</p>
          {eintraege
            .filter((e) => e.tag === t)
            .map((e, i) => {
              const p = personen.find((x) => x.m.id === e.wer);
              const inhalt = (
                <>
                  {p ? <Avatar name={p.m.name} farbe={p.farbe} groesse={22} profil={p.profil} /> : <span className="w-[22px]" />}
                  <span className="w-5 text-center">{e.emoji}</span>
                  <span className="min-w-0 flex-1">{e.text}</span>
                  {!e.zeit.endsWith("T22:59:00Z") && (
                    <span className="shrink-0 text-[11px] text-zinc-400">{new Date(e.zeit).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" })}</span>
                  )}
                </>
              );
              return e.link ? (
                <Link key={i} href={e.link} className="flex items-center gap-2 rounded-lg px-1 py-1 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  {inhalt}
                </Link>
              ) : (
                <div key={i} className="flex items-center gap-2 px-1 py-1 text-sm">
                  {inhalt}
                </div>
              );
            })}
        </div>
      ))}
    </div>
  );
}
