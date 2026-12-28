// Lädt alles für Gamification (Duell-Seite, Profil, Einblendungen) und rechnet es mit src/lib/spiel.ts + src/lib/gruppe.ts aus.
import type { SupabaseClient } from "@supabase/supabase-js";
import { ladeMitglieder, ladeRpcSeiten } from "@/lib/gruppeDaten";
import { KEINE_EXTRAS, XP, rangliste, type Bonus, type Extras, type Mitglied, type Platz, type TagZeile, type ZeitZeile } from "@/lib/gruppe";
import { gewinner, type Duell, type DuellAntwort } from "@/lib/duell";
import { artikel, bossItemSchaden, konto, schutzTage, type Kauf, type Konto } from "@/lib/shop";
import { SELTENHEIT, sammelItem } from "@/lib/sammeln";
import { endspurtFach } from "@/lib/events";
import { expeditionStand, type ExpeditionStand } from "@/lib/expedition";
import { anzeigeName } from "@/lib/lernen";
import { kurz, kursFarbe } from "@/lib/farben";
import { steckbriefFuer } from "@/lib/steckbrief";
import { plusTage, tagKey, wochenStart } from "@/lib/zeit";
import { zweittermine } from "@/lib/zweittermine";
import {
  aktuelleSaison,
  bossFuer,
  bossStand,
  levelVon,
  letzteSaison,
  montagVon,
  quizKaestchen,
  quizPunkte,
  quizSerie,
  tageBis,
  tagesFragen,
  wochenChallenges,
  wochenWerte,
  type BossStand,
  type Challenge,
  type Fokus,
  type Level,
  type Profil,
  type QuizAntwort,
  type Saison,
  type WochenWerte,
} from "@/lib/spiel";

export type ThemaZeile = { id: string; titel: string; course_id: string; katalog_anzahl: number | null; courses: { name: string } | null };
export type QuizZeile = { user_id: string; tag: string; antworten: QuizAntwort[]; punkte: number; ms: number; fertig: boolean; created_at: string };
export type Ereignis = {
  id: string;
  user_id: string;
  art: "abzeichen" | "level" | "challenge" | "boss" | "stupser" | "pokal" | "quiz" | "pomodoro" | "simulation" | "rechnen" | "combo" | "box" | "sammel" | "rueckblick" | "event" | "meilenstein";
  schluessel: string;
  emoji: string;
  titel: string;
  text: string | null;
  xp: number;
  an: string | null;
  gesehen: boolean;
  feed: boolean;
  created_at: string;
};

export type Fach = { id: string; name: string; farbe: string; themen: string[]; fragen: number; klausur: string | null; klausurZeit: string | null };
export type Boss = { fach: Fach; name: string; emoji: string; spruch: string; stand: BossStand };
export type FeedEintrag = { zeit: string; tag: string; wer: string; emoji: string; text: string; link?: string };

export type SpielStand = {
  heute: string;
  montag: string;
  mitglieder: Mitglied[];
  profile: Map<string, Profil>;
  plaetze: Platz[];
  level: Map<string, Level>;
  challenges: { proPerson: Map<string, Challenge[]>; team: Challenge };
  bosse: Boss[];
  saison: { saison: Saison; tageRest: number; punkte: Map<string, number> } | null;
  /** Pokale je Person (gewonnene Saisons) */
  pokale: Map<string, Saison[]>;
  feed: FeedEintrag[];
  quiz: QuizZeile[];
  quizSerie: Map<string, number>;
  faecher: Fach[];
  kursName: Map<string, string>;
  gruppeVon: Map<string, string>;
  themen: ThemaZeile[];
  duelle: Duell[];
  duellAntworten: DuellAntwort[];
  siege: Map<string, number>;
  ereignisse: Ereignis[];
  /** sitzende Fragen: Fach → Person → Anzahl */
  sitztFach: Map<string, Map<string, number>>;
  kaeufe: Kauf[];
  konten: Map<string, Konto>;
  /** Tagesbox-Gewinne und Sammel-Items */
  funde: Fund[];
  /** Antworten je Person, Tag und Fach (Fach = Gruppen-Kurs-ID) */
  tageFach: TagZeile[];
  zeiten: ZeitZeile[];
  /** Antworten je Person und Stunde (für Nacht-/Früh-Abzeichen) */
  stunden: { user_id: string; stunde: number; anzahl: number }[];
  /** Team-Expedition (gemeinsame Schritte) */
  expedition: ExpeditionStand;
};

export type Fund = { id: string; user_id: string; art: "box" | "sammel" | "meilenstein"; schluessel: string; inhalt: { id?: string; feld?: string; artikel?: string }; muenzen: number; created_at: string };

const ENDE_TAG = (tag: string) => `${tag}T22:59:00Z`;

export async function ladeSpielstand(supabase: SupabaseClient, ichId: string): Promise<SpielStand | null> {
  const heute = tagKey(new Date());
  const montag = wochenStart();
  const [mitglieder, profilRpc, tage, zeiten, { data: dz }, { data: th }, stunden, sitzt, { data: qz }, { data: ev }, { data: pt }, { data: kz }, { data: fz }] = await Promise.all([
    ladeMitglieder(supabase, ichId),
    supabase.rpc("gruppe_profile"),
    ladeRpcSeiten<TagZeile>(supabase, "gruppe_tage", { p_seit: "2026-01-01T00:00:00Z" }),
    ladeRpcSeiten<ZeitZeile>(supabase, "gruppe_lernzeit", { p_seit: "2026-01-01" }),
    supabase.from("duelle").select("*").order("created_at", { ascending: false }).limit(300),
    supabase.from("lernthemen").select("id, titel, course_id, katalog_anzahl, courses(name)").eq("status", "fertig").order("titel"),
    ladeRpcSeiten<{ user_id: string; stunde: number; anzahl: number }>(supabase, "gruppe_stunden", {}),
    ladeRpcSeiten<{ user_id: string; thema_id: string; sitzt: number; heute: number }>(supabase, "gruppe_sitzt", {}),
    supabase.from("tagesquiz").select("*").order("tag", { ascending: false }).limit(400),
    supabase.from("spiel_ereignisse").select("*").order("created_at", { ascending: false }).limit(400),
    supabase.from("pruefungstermine").select("titel, beginn").eq("angemeldet", true),
    supabase.from("shop_kaeufe").select("*").order("created_at"),
    supabase.from("spiel_funde").select("*").order("created_at"),
  ]);
  if (!mitglieder.length) return null;
  const kaeufe = (kz ?? []) as Kauf[];
  const funde = (fz ?? []) as Fund[];
  const personen = mitglieder.map((m) => m.id);
  const profile = new Map<string, Profil>(((profilRpc.data ?? []) as { id: string; profil: Profil }[]).map((p) => [p.id, p.profil ?? {}]));

  // ---- Fächer: Vorlesung + Übungsgruppe mit gleichem Kurznamen zusammen ----
  const themen = (th ?? []) as unknown as ThemaZeile[];
  const kursName = new Map<string, string>();
  const vollName = new Map<string, string>();
  for (const t of themen)
    if (t.courses) {
      kursName.set(t.course_id, kurz(anzeigeName(t.courses.name)));
      vollName.set(t.course_id, t.courses.name);
    }
  const gruppeVon = new Map<string, string>();
  for (const [id, name] of kursName) gruppeVon.set(id, [...kursName].find(([, n]) => n === name)![0]);
  const termine = (pt ?? []) as { titel: string; beginn: string | null }[];
  const faecher: Fach[] = [...kursName]
    .filter(([id]) => gruppeVon.get(id) === id)
    .map(([id, name]) => {
      const meine = themen.filter((t) => gruppeVon.get(t.course_id) === id);
      const s = steckbriefFuer(anzeigeName(vollName.get(id) ?? name));
      const termin = s ? termine.find((p) => p.beginn && s.portal2.test(p.titel)) : undefined;
      return {
        id,
        name,
        farbe: kursFarbe(name),
        themen: meine.map((t) => t.id),
        fragen: meine.reduce((x, t) => x + (t.katalog_anzahl ?? 0), 0),
        klausur: termin?.beginn ? tagKey(new Date(termin.beginn)) : null,
        klausurZeit: termin?.beginn ?? null,
      };
    });
  const fachVonThema = new Map<string, string>();
  for (const f of faecher) for (const t of f.themen) fachVonThema.set(t, f.id);

  // sitzende Fragen je Person und Fach
  const sitztFach = new Map<string, Map<string, number>>(); // fach → person → n
  const heuteFach = new Map<string, Map<string, number>>();
  for (const z of sitzt) {
    const f = fachVonThema.get(z.thema_id);
    if (!f) continue;
    if (!sitztFach.has(f)) (sitztFach.set(f, new Map()), heuteFach.set(f, new Map()));
    sitztFach.get(f)!.set(z.user_id, (sitztFach.get(f)!.get(z.user_id) ?? 0) + z.sitzt);
    heuteFach.get(f)!.set(z.user_id, (heuteFach.get(f)!.get(z.user_id) ?? 0) + z.heute);
  }

  // ---- Duelle ----
  const duelle = (dz ?? []) as Duell[];
  const fertige = duelle.filter((d) => d.status === "fertig");
  const ids = duelle.map((d) => d.id);
  const duellAntworten: DuellAntwort[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const { data } = await supabase.from("duell_antworten").select("*").in("duell_id", ids.slice(i, i + 100));
    duellAntworten.push(...((data ?? []) as DuellAntwort[]));
  }
  const vonDuell = (id: string) => duellAntworten.filter((a) => a.duell_id === id);
  const siege = new Map<string, number>();
  for (const d of fertige) {
    const g = gewinner(d, vonDuell(d.id));
    if (g) siege.set(g, (siege.get(g) ?? 0) + 1);
  }

  const quiz = ((qz ?? []) as QuizZeile[]).filter((q) => personen.includes(q.user_id));
  const ereignisse = ((ev ?? []) as Ereignis[]).filter((e) => personen.includes(e.user_id));

  // ---- Wochenwerte und Challenges (alle Wochen seit der ersten Antwort) ----
  const tageFach = tage.map((t) => ({ ...t, course_id: gruppeVon.get(t.course_id) ?? t.course_id }));
  const klausuren: Fokus[] = faecher.filter((f) => f.klausur && f.fragen > 0).map((f) => ({ kursId: f.id, name: f.name, datum: f.klausur! }));
  const cache = new Map<string, WochenWerte>();
  const werte = (p: string, mo: string) => {
    const k = `${p}|${mo}`;
    if (!cache.has(k))
      cache.set(
        k,
        wochenWerte(
          mo,
          tageFach.filter((t) => t.user_id === p),
          zeiten.filter((z) => z.user_id === p),
          fertige.filter((d) => d.von === p || d.gegen === p).map((d) => tagKey(new Date(d.fertig_at ?? d.created_at))),
          quiz.filter((q) => q.user_id === p && q.fertig).map((q) => q.tag),
        ),
      );
    return cache.get(k)!;
  };
  const erste = [...tage.map((t) => t.tag), heute].sort()[0];
  const bonus = new Map<string, Bonus[]>(personen.map((p) => [p, []]));
  const geschafft = new Map<string, number>();
  let challenges: SpielStand["challenges"] = { proPerson: new Map(), team: { id: "", emoji: "", titel: "", xp: 0, ziel: 1, wert: 0, geschafft: false, stand: "", team: true } };
  for (let mo = montagVon(erste); mo <= montag; mo = plusTage(mo, 7)) {
    const c = wochenChallenges(mo, personen, werte, klausuren);
    const tag = mo === montag ? heute : plusTage(mo, 6);
    for (const p of personen) {
      for (const ch of [...(c.proPerson.get(p) ?? []), c.team]) {
        if (!ch.geschafft) continue;
        bonus.get(p)!.push({ tag, xp: ch.xp, grund: `Challenge: ${ch.titel}` });
        geschafft.set(p, (geschafft.get(p) ?? 0) + 1);
      }
    }
    if (mo === montag) challenges = c;
  }

  // ---- Tages-Quiz ----
  for (const q of quiz.filter((x) => x.fertig)) bonus.get(q.user_id)?.push({ tag: q.tag, xp: quizPunkte(q.antworten), grund: "Tages-Quiz" });
  // ---- Boss-Herzen u. a. (gespeicherte XP) ----
  for (const e of ereignisse.filter((x) => x.xp > 0)) bonus.get(e.user_id)?.push({ tag: tagKey(new Date(e.created_at)), xp: e.xp, grund: e.titel });

  // ---- Event „Klausur-Endspurt“: Fach der nächsten Klausur zählt doppelt ----
  const klausurTage = faecher.filter((f) => f.klausur).map((f) => ({ id: f.id, tag: f.klausur! }));
  for (const t of tageFach) {
    if (endspurtFach(t.tag, klausurTage) !== t.course_id) continue;
    const xp = t.richtig * XP.richtig + t.teilweise * XP.teilweise + t.falsch * XP.falsch;
    if (xp > 0) bonus.get(t.user_id)?.push({ tag: t.tag, xp, grund: "🔥 Endspurt ×2" });
  }

  // ---- Zusatzwerte für Abzeichen ----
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
    e.blitz = duellAntworten.filter((x) => x.user_id === m.id && x.bewertung === "richtig" && x.gewaehlt && x.ms !== null && x.ms < 3000).length;
    e.bestesFach = Math.max(0, ...faecher.filter((f) => f.fragen >= 20).map((f) => Math.round(((sitztFach.get(f.id)?.get(m.id) ?? 0) / f.fragen) * 100)));
    const proTag = new Map<string, number>();
    for (const z of zeiten.filter((x) => x.user_id === m.id)) proTag.set(z.tag, (proTag.get(z.tag) ?? 0) + z.sekunden);
    e.lernzeitBesterTag = Math.max(0, ...proTag.values());
    e.quizPerfekt = quiz.filter((q) => q.user_id === m.id && q.fertig && q.antworten.length === 3 && q.antworten.every((a) => a.b === "richtig")).length;
    e.challenges = geschafft.get(m.id) ?? 0;
    e.schutz = [...schutzTage(kaeufe, m.id)];
    e.bossHerzen = ereignisse.filter((x) => x.user_id === m.id && x.art === "boss" && x.schluessel.startsWith("boss:")).length;
    extras.set(m.id, e);
  }

  const plaetze = rangliste(mitglieder, tageFach, zeiten, siege, heute, montag, extras, bonus);
  const level = new Map(plaetze.map((p) => [p.mitglied.id, levelVon(p.xpGesamt)]));

  // ---- Bosse: kommende Klausuren ----
  const bosse: Boss[] = faecher
    .filter((f) => f.klausur && f.klausur >= heute && f.fragen > 0)
    .sort((a, b) => a.klausur!.localeCompare(b.klausur!))
    .map((f) => {
      const b = bossFuer(f.name);
      return { fach: f, ...b, stand: bossStand(f.fragen, personen, sitztFach.get(f.id) ?? new Map(), heuteFach.get(f.id) ?? new Map(), tageBis(heute, f.klausur!), bossItemSchaden(kaeufe, f.id)) };
    });

  // ---- Saison ----
  const s = aktuelleSaison(heute);
  const saisonPunkte = (sa: Saison) =>
    new Map(plaetze.map((p) => [p.mitglied.id, [...p.xpProTag].filter(([t]) => t >= sa.start && t <= sa.ende).reduce((x, [, v]) => x + v, 0)]));
  const saison = s ? { saison: s, tageRest: tageBis(heute, s.ende), punkte: saisonPunkte(s) } : null;
  const pokale = new Map<string, Saison[]>();
  const fertigeSaison = letzteSaison(heute);
  if (fertigeSaison) {
    const pk = saisonPunkte(fertigeSaison);
    const max = Math.max(0, ...pk.values());
    if (max > 0) for (const [p, v] of pk) if (v === max) pokale.set(p, [...(pokale.get(p) ?? []), fertigeSaison]);
  }

  // ---- Münzen ----
  // Nicht angenommene Live-Einladungen (älter als 30 Min.) reservieren keine Münzen mehr
  const wettDuelle = duelle.map((d) => ({
    von: d.von,
    gegen: d.gegen,
    einsatz: d.einsatz ?? 0,
    status: d.status === "offen" && Date.now() - Date.parse(d.created_at) > 30 * 60000 ? "abgelaufen" : d.status,
    gewinner: d.status === "fertig" ? gewinner(d, vonDuell(d.id)) : null,
  }));
  const konten = new Map(plaetze.map((p) => [p.mitglied.id, konto(p.xpGesamt, kaeufe, wettDuelle, p.mitglied.id, funde.filter((f) => f.user_id === p.mitglied.id).reduce((x, f) => x + f.muenzen, 0))]));

  // ---- Tages-Quiz-Serie ----
  const serie = new Map(personen.map((p) => [p, quizSerie(new Set(quiz.filter((q) => q.user_id === p && q.fertig).map((q) => q.tag)), heute)]));

  // ---- Aktivitäts-Feed ----
  const name = (id: string) => (id === ichId ? "Du" : (mitglieder.find((m) => m.id === id)?.name ?? "Jemand"));
  const feed: FeedEintrag[] = [];
  const seit = plusTage(heute, -13);
  for (const e of ereignisse) {
    if (!e.feed || tagKey(new Date(e.created_at)) < seit) continue;
    if (e.art === "stupser") {
      if (e.user_id !== ichId && e.an !== ichId) continue;
      feed.push({ zeit: e.created_at, tag: tagKey(new Date(e.created_at)), wer: e.user_id, emoji: e.emoji, text: `${name(e.user_id)} → ${e.an === ichId ? "dich" : name(e.an ?? "")}: ${e.titel}` });
      continue;
    }
    feed.push({ zeit: e.created_at, tag: tagKey(new Date(e.created_at)), wer: e.user_id, emoji: e.emoji, text: `${name(e.user_id)}: ${e.titel}${e.xp ? ` (+${e.xp} XP)` : ""}` });
  }
  for (const d of fertige) {
    const zeit = d.fertig_at ?? d.created_at;
    if (tagKey(new Date(zeit)) < seit) continue;
    const g = gewinner(d, vonDuell(d.id));
    const einsatz = [d.einsatz ? `${d.einsatz} 🪙` : "", d.wette ?? ""].filter(Boolean).join(" + ");
    const text =
      (g ? `${name(g)} ${g === ichId ? "hast" : "hat"} das Quizduell „${d.titel}“ gegen ${g === d.von ? (d.gegen === ichId ? "dich" : name(d.gegen)) : d.von === ichId ? "dich" : name(d.von)} gewonnen` : `Quizduell „${d.titel}“: unentschieden`) +
      (einsatz && g ? ` und kassiert: ${einsatz}` : "");
    feed.push({ zeit, tag: tagKey(new Date(zeit)), wer: g ?? d.von, emoji: g ? "⚔️" : "🤝", text, link: `/duell/${d.id}` });
  }
  for (const f of funde) {
    if (tagKey(new Date(f.created_at)) < seit) continue;
    const item = f.art === "sammel" && f.inhalt.id ? sammelItem(f.inhalt.id) : null;
    if (item && item.seltenheit !== "gewoehnlich")
      feed.push({ zeit: f.created_at, tag: tagKey(new Date(f.created_at)), wer: f.user_id, emoji: item.emoji, text: `${name(f.user_id)} ${f.user_id === ichId ? "hast" : "hat"} ${SELTENHEIT[item.seltenheit].name.toLowerCase()}es Sammel-Item gefunden: ${item.name}`, link: "/duell/album" });
    if (f.art === "box" && f.inhalt.artikel) {
      const a = artikel(f.inhalt.artikel);
      if (a?.exklusiv) feed.push({ zeit: f.created_at, tag: tagKey(new Date(f.created_at)), wer: f.user_id, emoji: "🎰", text: `${name(f.user_id)}: Glücksrad-Jackpot! ${a.emoji} ${a.name}` });
    }
  }
  for (const q of quiz.filter((x) => x.fertig && x.tag >= seit))
    feed.push({ zeit: q.created_at, tag: q.tag, wer: q.user_id, emoji: "🧩", text: `${name(q.user_id)}: Tages-Quiz ${quizKaestchen(q.antworten)} in ${Math.round(q.ms / 1000)} s` });
  // Lerntage (ab 10 Fragen): eine Zeile je Person und Tag
  const lernTage = new Map<string, { fragen: number; faecher: Map<string, number> }>();
  for (const t of tageFach) {
    if (t.tag < seit) continue;
    const k = `${t.user_id}|${t.tag}`;
    const x = lernTage.get(k) ?? { fragen: 0, faecher: new Map() };
    const n = t.richtig + t.teilweise + t.falsch;
    x.fragen += n;
    x.faecher.set(t.course_id, (x.faecher.get(t.course_id) ?? 0) + n);
    lernTage.set(k, x);
  }
  for (const [k, x] of lernTage) {
    if (x.fragen < 10) continue;
    const [uid, tag] = k.split("|");
    const top = [...x.faecher].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => kursName.get(id) ?? "?");
    const m = mitglieder.find((y) => y.id === uid);
    const zeit = tag === heute && m?.zuletzt ? m.zuletzt : ENDE_TAG(tag);
    feed.push({ zeit, tag, wer: uid, emoji: "📖", text: `${name(uid)} ${uid === ichId ? "hast" : "hat"} ${x.fragen} Fragen geübt (${top.join(", ")})` });
  }
  feed.sort((a, b) => b.zeit.localeCompare(a.zeit));

  return {
    heute,
    montag,
    mitglieder,
    profile,
    plaetze,
    level,
    challenges,
    bosse,
    saison,
    pokale,
    feed: feed.slice(0, 60),
    quiz,
    quizSerie: serie,
    faecher,
    kursName,
    gruppeVon,
    themen,
    duelle,
    duellAntworten,
    siege,
    ereignisse,
    sitztFach,
    kaeufe,
    konten,
    funde,
    tageFach,
    zeiten,
    stunden,
    expedition: expeditionStand(heute, personen, tageFach, faecher),
  };
}

/**
 * Die 3 Fragen des Tages (für die ganze Gruppe gleich). Wer zuerst öffnet, legt sie fest:
 * Multiple Choice aus den Fächern der nächsten zwei Klausuren (sonst aus allen Fächern).
 */
export async function tagesquizFragen(supabase: SupabaseClient, besitzer: string, heute: string): Promise<{ t: string; n: number }[]> {
  const { data: da } = await supabase.from("tagesquiz_fragen").select("fragen").eq("besitzer", besitzer).eq("tag", heute).maybeSingle();
  if (da?.fragen) return da.fragen as { t: string; n: number }[];
  const [{ data: th }, { data: pt }] = await Promise.all([
    supabase.from("lernthemen").select("id, course_id, katalog, courses(name)").eq("status", "fertig"),
    supabase.from("pruefungstermine").select("titel, beginn").eq("angemeldet", true),
  ]);
  type T = { id: string; course_id: string; katalog: { frage?: string; optionen?: unknown[] }[] | null; courses: { name: string } | null };
  const themen = (th ?? []) as unknown as T[];
  const termine = ((pt ?? []) as { titel: string; beginn: string | null }[]).filter((p) => p.beginn && tagKey(new Date(p.beginn)) >= heute).sort((a, b) => a.beginn!.localeCompare(b.beginn!));
  // dazu die Zweittermine (das Quiz ist für die ganze Gruppe gleich, also auch die von Mitgliedern)
  const zweite = zweittermine(true, termine.map((p) => ({ titel: p.titel, start: new Date(p.beginn!) }))).filter((z) => tagKey(z.start) >= heute);
  const naechste = [...termine, ...zweite].slice(0, 2);
  const passt = (t: T) => {
    const s = t.courses ? steckbriefFuer(anzeigeName(t.courses.name)) : null;
    return !!s && naechste.some((p) => s.portal2.test(p.titel));
  };
  const kandidaten = (liste: T[]) =>
    liste.flatMap((t) => (t.katalog ?? []).flatMap((f, n) => (f?.frage && Array.isArray(f.optionen) && f.optionen.length >= 2 ? [{ t: t.id, n }] : [])));
  let k = kandidaten(themen.filter(passt));
  if (k.length < 3) k = kandidaten(themen);
  const fragen = tagesFragen(k, heute);
  if (!fragen.length) return [];
  await supabase.from("tagesquiz_fragen").upsert({ besitzer, tag: heute, fragen }, { onConflict: "besitzer,tag", ignoreDuplicates: true });
  const { data: neu } = await supabase.from("tagesquiz_fragen").select("fragen").eq("besitzer", besitzer).eq("tag", heute).maybeSingle();
  return (neu?.fragen as { t: string; n: number }[]) ?? fragen;
}
