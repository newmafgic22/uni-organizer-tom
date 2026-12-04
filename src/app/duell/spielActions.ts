"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { ladeSpielstand, type Ereignis } from "@/lib/spielDaten";
import { ladeMitglieder } from "@/lib/gruppeDaten";
import { gewinner, mcBewertung } from "@/lib/duell";
import { profilBereinigen, shopWert, quizPunkte, stufenName, STUPSER, type Profil, type QuizAntwort } from "@/lib/spiel";
import type { KatalogFrage } from "@/lib/lernen";
import { tagKey } from "@/lib/zeit";
import { artikel, stickerVon, type Kauf } from "@/lib/shop";
import { GEHEIME, GEHEIM_XP, MEILENSTEINE, meilensteinSkins, type GeheimKontext } from "@/lib/geheim";
import { EXPEDITION } from "@/lib/expedition";
import { SAMMEL_FAECHER, SAMMEL_ITEMS, album, sammelItem } from "@/lib/sammeln";

type Db = Awaited<ReturnType<typeof requireUser>>["supabase"];

export type Hinweis = Pick<Ereignis, "id" | "art" | "emoji" | "titel" | "text" | "xp" | "user_id" | "an"> & { vonName?: string };
export type MeinLevel = { level: number; emoji: string; titel: string; prozent: number; muenzen?: number; theme?: string | null };

type Neu = { schluessel: string; art: Ereignis["art"]; emoji: string; titel: string; text?: string; xp?: number; still?: boolean };

/**
 * Prüft, was seit dem letzten Mal neu erreicht wurde (Abzeichen-Stufen, Level, Challenges, Boss-Herzen, Pokal),
 * speichert es als Ereignis (für Feed und Einblendung) und gibt alle noch nicht gezeigten Hinweise zurück.
 */
export async function pruefeErfolge(): Promise<{ hinweise: Hinweis[]; level: MeinLevel | null }> {
  const { supabase, user } = await requireUser();
  if (!user) return { hinweise: [], level: null };
  const st = await ladeSpielstand(supabase, user.id).catch(() => null);
  if (!st) return { hinweise: await ungesehen(supabase, user.id), level: null };
  const ich = st.plaetze.find((p) => p.mitglied.ich);
  const lv = st.level.get(user.id) ?? null;
  if (!ich || !lv) return { hinweise: await ungesehen(supabase, user.id), level: null };

  const neu: Neu[] = [];
  for (const a of ich.abzeichen)
    for (let s = 1; s <= a.stufe; s++)
      neu.push({
        schluessel: `abz:${a.id}:${s}`,
        art: "abzeichen",
        emoji: a.emoji,
        titel: `${stufenName(a.titel, s)} freigeschaltet`,
        text: s < 5 ? `Nächste Stufe: ${a.text}` : "Höchste Stufe erreicht!",
        still: s < a.stufe,
      });
  neu.push({ schluessel: `level:${lv.level}`, art: "level", emoji: lv.emoji, titel: `Level ${lv.level} erreicht`, text: `Titel: ${lv.emoji} ${lv.titel}` });
  for (const c of [...(st.challenges.proPerson.get(user.id) ?? []), st.challenges.team])
    if (c.geschafft) neu.push({ schluessel: `ch:${st.montag}:${c.id}`, art: "challenge", emoji: c.emoji, titel: `Challenge geschafft: ${c.titel}`, text: `+${c.xp} Bonus-XP${c.team ? " für euch beide" : ""}` });
  for (const b of st.bosse)
    for (let h = 1; h <= b.stand.herzenWeg; h++)
      neu.push({
        schluessel: `boss:${b.fach.id}:${h}`,
        art: "boss",
        emoji: b.emoji,
        titel: h >= 5 ? `${b.name} (${b.fach.name}) besiegt!` : `${b.name}: Herz ${h}/5 zerschlagen`,
        text: `+100 XP · ${b.fach.name}`,
        xp: 100,
        still: h < b.stand.herzenWeg,
      });
  // Meilensteine (Level 5/10/20): Skins + Münzen geschenkt
  const meilensteine = MEILENSTEINE.filter((m) => lv.level >= m.level);
  for (const m of meilensteine) {
    const skins = meilensteinSkins(m.level);
    neu.push({ schluessel: `meilenstein:${m.level}`, art: "meilenstein", emoji: "🎖️", titel: `Meilenstein Level ${m.level}!`, text: `${skins.map((a) => `${a.emoji} ${a.name}`).join(", ")} + ${m.muenzen} 🪙` });
  }
  if (meilensteine.length)
    await supabase
      .from("spiel_funde")
      .upsert(meilensteine.map((m) => ({ user_id: user.id, art: "meilenstein", schluessel: `meilenstein:${m.level}`, inhalt: {}, muenzen: m.muenzen })), { onConflict: "user_id,schluessel", ignoreDuplicates: true });

  // Team-Expedition: Etappen-Belohnungen (Münzen bzw. Team-Skins) für alle
  const etappen = EXPEDITION.etappen.filter((x) => st.expedition.schritte >= x.bei);
  for (const x of etappen)
    neu.push({ schluessel: `expedition:${EXPEDITION.id}:${x.nr}`, art: "event", emoji: "🧭", titel: x.nr === 5 ? "Expedition geschafft: ihr seid am Schloss!" : `Expedition: Etappe ${x.nr} (${x.name}) erreicht`, text: `Team-Belohnung: ${x.lohn}`, still: x.nr < etappen.length });
  if (etappen.length) {
    await supabase
      .from("spiel_funde")
      .upsert(etappen.map((x) => ({ user_id: user.id, art: "meilenstein", schluessel: `expedition:${EXPEDITION.id}:${x.nr}`, inhalt: { artikel: x.artikel ?? null }, muenzen: x.muenzen ?? 0 })), { onConflict: "user_id,schluessel", ignoreDuplicates: true });
    const skins = etappen.flatMap((x) => (x.artikel && !st.kaeufe.some((k) => k.user_id === user.id && k.artikel === x.artikel) ? [x.artikel] : []));
    if (skins.length) await supabase.from("shop_kaeufe").insert(skins.map((id) => ({ user_id: user.id, artikel: id, preis: 0, ziel: "expedition" })));
  }

  // Geheime Abzeichen
  const meineFunde = st.funde.filter((f) => f.user_id === user.id);
  const albumIch = album(meineFunde, user.id);
  const { data: sims } = await supabase.from("simulationen").select("punkte, gesamt").eq("user_id", user.id);
  const meineDuelle = st.duelle.filter((d) => d.status === "fertig" && [d.von, d.gegen].includes(user.id));
  const gewinnerVon = (d: (typeof meineDuelle)[number]) => gewinner(d, st.duellAntworten.filter((a) => a.duell_id === d.id));
  const kontext: GeheimKontext = {
    simPerfekt: (sims ?? []).some((x) => Number(x.gesamt) > 0 && Number(x.punkte) >= Number(x.gesamt)),
    comboRekord: Math.max(0, ...st.ereignisse.filter((e) => e.user_id === user.id && e.art === "combo").map((e) => Number(e.text) || 0)),
    legendaerGefunden: [...albumIch.keys()].some((id) => sammelItem(id)?.seltenheit === "legendaer"),
    fachKomplett: SAMMEL_FAECHER.some((f) => SAMMEL_ITEMS.filter((x) => x.fach === f.key).every((x) => albumIch.has(x.id))),
    jackpot: st.kaeufe.some((k) => k.user_id === user.id && artikel(k.artikel)?.exklusiv),
    geisterstunde: st.stunden.some((x) => x.user_id === user.id && x.stunde === 3 && x.anzahl > 0),
    unentschieden: meineDuelle.some((d) => !gewinnerVon(d) && st.duellAntworten.some((a) => a.duell_id === d.id)),
    wettGewinnMax: Math.max(0, ...meineDuelle.filter((d) => (d.einsatz ?? 0) > 0 && gewinnerVon(d) === user.id).map((d) => d.einsatz ?? 0)),
  };
  for (const g of GEHEIME.filter((x) => x.erreicht(kontext)))
    neu.push({ schluessel: `geheim:${g.id}`, art: "abzeichen", emoji: g.emoji, titel: `Geheimes Abzeichen: ${g.name}`, text: `${g.text} · +${GEHEIM_XP} XP`, xp: GEHEIM_XP });

  for (const s of st.pokale.get(user.id) ?? []) neu.push({ schluessel: `pokal:${s.id}`, art: "pokal", emoji: "🏆", titel: `Saison-Pokal gewonnen: ${s.name}`, text: "Glückwunsch, Champion!" });

  const { data: vorhanden } = await supabase.from("spiel_ereignisse").select("schluessel").eq("user_id", user.id).neq("art", "stupser");
  const schon = new Set((vorhanden ?? []).map((x) => x.schluessel as string));
  const ersterLauf = schon.size === 0; // alles bisher Erreichte still übernehmen, sonst gäbe es eine Flut an Einblendungen
  const fehlt = neu.filter((n) => !schon.has(n.schluessel));
  // Level: nur das aktuelle zeigen
  if (fehlt.length) {
    await supabase.from("spiel_ereignisse").upsert(
      fehlt.map((n) => ({
        user_id: user.id,
        art: n.art,
        schluessel: n.schluessel,
        emoji: n.emoji,
        titel: n.titel,
        text: n.text ?? null,
        xp: n.xp ?? 0,
        gesehen: ersterLauf || !!n.still,
        feed: !ersterLauf && !n.still,
      })),
      { onConflict: "user_id,schluessel", ignoreDuplicates: true },
    );
  }
  return { hinweise: await ungesehen(supabase, user.id), level: { level: lv.level, emoji: lv.emoji, titel: lv.titel, prozent: lv.prozent, muenzen: st.konten.get(user.id)?.frei, theme: shopWert(st.profile.get(user.id)?.theme) } };
}

async function ungesehen(supabase: Db, ich: string): Promise<Hinweis[]> {
  const { data } = await supabase
    .from("spiel_ereignisse")
    .select("id, art, emoji, titel, text, xp, user_id, an")
    .or(`and(user_id.eq.${ich},gesehen.eq.false,art.neq.stupser),and(an.eq.${ich},gesehen.eq.false)`)
    .order("created_at")
    .limit(10);
  const liste = (data ?? []) as Hinweis[];
  if (liste.some((h) => h.art === "stupser")) {
    const m = await ladeMitglieder(supabase, ich);
    for (const h of liste) h.vonName = m.find((x) => x.id === h.user_id)?.name;
  }
  return liste;
}

/** Nur die offenen Hinweise (schnell, z. B. wenn ein Stupser live ankommt) */
export async function offeneHinweise(): Promise<Hinweis[]> {
  const { supabase, user } = await requireUser();
  return user ? ungesehen(supabase, user.id) : [];
}

export async function gesehen(ids: string[]) {
  const { supabase, user } = await requireUser();
  if (!user || !ids.length) return;
  await supabase.from("spiel_ereignisse").update({ gesehen: true }).in("id", ids.slice(0, 50));
}

// ---------- Anstupsen ----------

export async function stupsen(an: string, art: string): Promise<{ ok: boolean; fehler?: string }> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false };
  let s = STUPSER[art];
  if (!s) {
    const { data: kz } = await supabase.from("shop_kaeufe").select("*").eq("user_id", user.id).like("artikel", "sticker-%");
    s = stickerVon((kz ?? []) as Kauf[], user.id)[art];
  }
  if (!s) return { ok: false, fehler: "Diesen Sticker hast du nicht." };
  const m = await ladeMitglieder(supabase, user.id);
  if (!m.some((x) => x.id === an && !x.ich)) return { ok: false, fehler: "Person nicht gefunden" };
  const { data: letzte } = await supabase
    .from("spiel_ereignisse")
    .select("created_at")
    .eq("user_id", user.id)
    .eq("an", an)
    .eq("art", "stupser")
    .gte("created_at", new Date(Date.now() - 5 * 60000).toISOString())
    .limit(1);
  if (letzte?.length) return { ok: false, fehler: "Gerade erst gestupst. In ein paar Minuten wieder." };
  const { error } = await supabase
    .from("spiel_ereignisse")
    .insert({ user_id: user.id, art: "stupser", schluessel: `stupser:${Date.now()}`, emoji: s.emoji, titel: s.text, an });
  if (error) return { ok: false, fehler: error.message };
  revalidatePath("/duell");
  return { ok: true };
}

// ---------- Tages-Quiz ----------

export async function quizAntwort(idx: number, gewaehlt: number[], ms: number): Promise<{ ok: boolean; b?: QuizAntwort["b"]; fertig?: boolean }> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false };
  const heute = tagKey(new Date());
  const besitzer = (user.app_metadata?.besitzer as string | undefined) || user.id;
  const { data: tf } = await supabase.from("tagesquiz_fragen").select("fragen").eq("besitzer", besitzer).eq("tag", heute).maybeSingle();
  const fragen = (tf?.fragen ?? []) as { t: string; n: number }[];
  const ref = fragen[idx];
  if (!ref) return { ok: false };
  const { data: zeile } = await supabase.from("tagesquiz").select("antworten, fertig").eq("user_id", user.id).eq("tag", heute).maybeSingle();
  const bisher = ((zeile?.antworten ?? []) as QuizAntwort[]).slice();
  if (zeile?.fertig || bisher.length !== idx) return { ok: false };
  const { data: th } = await supabase.from("lernthemen").select("katalog").eq("id", ref.t).maybeSingle();
  const f = ((th?.katalog as KatalogFrage[] | null) ?? [])[ref.n];
  if (!f?.optionen?.length) return { ok: false };
  const b = mcBewertung(f.optionen, gewaehlt);
  const neu = [...bisher, { b, ms: Math.max(0, Math.min(Math.round(ms), 600_000)), g: gewaehlt }];
  const fertig = neu.length >= fragen.length;
  const satz = { user_id: user.id, tag: heute, antworten: neu, fertig, punkte: quizPunkte(neu), ms: neu.reduce((s, a) => s + a.ms, 0) };
  const { error } = zeile ? await supabase.from("tagesquiz").update(satz).eq("user_id", user.id).eq("tag", heute).eq("fertig", false) : await supabase.from("tagesquiz").insert(satz);
  if (error) return { ok: false };
  // zählt auch fürs normale Lernen (Wiederholen, Schwächen, Rangliste)
  await supabase.from("antworten").insert({ user_id: user.id, thema_id: ref.t, art: "katalog", nr: ref.n, afb: f.afb ?? null, bewertung: b });
  if (fertig) revalidatePath("/duell");
  return { ok: true, b, fertig };
}

// ---------- Profil ----------

export async function profilSpeichern(p: Profil): Promise<{ ok: boolean }> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false };
  const st = await ladeSpielstand(supabase, user.id);
  const ich = st?.plaetze.find((x) => x.mitglied.ich);
  if (!st || !ich) return { ok: false };
  const gekauft = st.kaeufe.filter((k) => k.user_id === user.id).map((k) => k.artikel);
  const sauber = profilBereinigen(p, { level: st.level.get(user.id)?.level ?? 1, abzeichen: ich.abzeichen, pokale: st.pokale.get(user.id)?.length ?? 0, gekauft });
  const { error } = await supabase.from("user_settings").upsert({ user_id: user.id, profil: sauber }, { onConflict: "user_id" });
  revalidatePath("/profil");
  revalidatePath("/duell");
  return { ok: !error };
}

// ---------- Noten von Hand ----------

export async function noteEintragen(titel: string, note: number, ects: number): Promise<{ ok: boolean; fehler?: string }> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false };
  const t = titel.trim().slice(0, 120);
  const n = Math.round(Number(note) * 10) / 10;
  const e = Math.round(Number(ects) * 10) / 10;
  if (!t || !(n >= 1 && n <= 5) || !(e > 0 && e <= 60)) return { ok: false, fehler: "Bitte Fach, Note (1,0–5,0) und ECTS angeben." };
  const { error } = await supabase.from("eigene_noten").insert({ user_id: user.id, titel: t, note: n, ects: e });
  revalidatePath("/profil");
  return error ? { ok: false, fehler: "Speichern hat nicht geklappt." } : { ok: true };
}

export async function noteLoeschen(id: string) {
  const { supabase, user } = await requireUser();
  if (!user) return;
  await supabase.from("eigene_noten").delete().eq("id", id).eq("user_id", user.id);
  revalidatePath("/profil");
}

export async function notenTeilen(an: boolean) {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false };
  const { error } = await supabase.from("user_settings").upsert({ user_id: user.id, noten_teilen: !!an }, { onConflict: "user_id" });
  revalidatePath("/profil");
  revalidatePath("/duell");
  return { ok: !error };
}
