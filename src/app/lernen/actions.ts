"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { istMitglied } from "@/lib/allowed";
import { ladeTermine } from "@/lib/daten";
import { istKlausur } from "@/lib/ical";
import { klausurFuer } from "@/lib/lernen";
import { lohntThema, themaTitel, themenAnlegen } from "@/lib/einreihen";
import { findeStelle } from "@/lib/stelle";
import { altklausurTermine } from "@/lib/altklausur";
import { markdown } from "@/lib/markdown";
import { schoenerTitel } from "@/lib/lernen";
import { tagKey, tagStart } from "@/lib/zeit";
import { FEST_THEMA } from "@/lib/festeKlausuren";
import { SCHALTER_KEY, type FachSchalter } from "@/lib/erledigt";
import { FUND_CHANCE, SELTENHEIT, comboBonus, comboMulti, comboSerie, fundZiehen, sammelFachVon, type SammelItem } from "@/lib/sammeln";

type Db = Awaited<ReturnType<typeof requireUser>>["supabase"];
export type AntwortErgebnis = { ok: boolean; combo?: number; multi?: number; bonus?: number; fund?: (SammelItem & { doppelt: boolean; muenzen: number }) | null };

export async function themaAnlegen(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user || istMitglied(user)) return; // Mitglieder lesen nur mit, die Warteschlange gehört dem Besitzer
  const materialId = String(form.get("material_id"));
  const { data: m } = await supabase
    .from("materials")
    .select("id, course_id, dateiname, courses(name)")
    .eq("id", materialId)
    .single();
  if (!m) return;
  const kursname = (m.courses as unknown as { name: string } | null)?.name ?? "";
  const klausurAm = await klausurDatum(supabase, kursname);
  const titel = themaTitel(m.dateiname);
  await supabase
    .from("lernthemen")
    .upsert(
      { user_id: user.id, material_id: m.id, course_id: m.course_id, titel, klausur_am: klausurAm },
      { onConflict: "user_id,material_id", ignoreDuplicates: true },
    );
  revalidatePath("/", "layout");
}

async function klausurDatum(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], kursname: string) {
  try {
    const jetzt = new Date();
    const { termine } = await ladeTermine(supabase, jetzt, new Date(jetzt.getTime() + 200 * 86400_000));
    return klausurFuer(kursname, termine.filter(istKlausur))?.start.toISOString() ?? null;
  } catch {
    return null; // ohne Klausurdatum geht es auch
  }
}

/** Alle Vorlesungen eines Kurses einreihen und neue Vorlesungen künftig automatisch einreihen. */
export async function alleEinreihen(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user || istMitglied(user)) return; // Mitglieder lesen nur mit, die Warteschlange gehört dem Besitzer
  const kursId = String(form.get("kurs_id"));
  const { data: kurs } = await supabase.from("courses").select("id, name").eq("id", kursId).single();
  if (!kurs) return;
  const { data: mats } = await supabase.from("materials").select("id, course_id, dateiname, hat_text").eq("course_id", kursId).limit(1000);
  await themenAnlegen(supabase, user.id, (mats ?? []).filter(lohntThema), await klausurDatum(supabase, kurs.name));
  await supabase.from("courses").update({ auto_einreihen: true }).eq("id", kursId);
  revalidatePath("/", "layout");
}

export async function autoAus(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user || istMitglied(user)) return;
  await supabase.from("courses").update({ auto_einreihen: false }).eq("id", String(form.get("kurs_id")));
  revalidatePath("/", "layout");
}

export async function klausurInfoSpeichern(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user || istMitglied(user)) return;
  const info = String(form.get("klausur_info") ?? "").trim().slice(0, 4000);
  const datum = String(form.get("klausur_datum") ?? "");
  await supabase
    .from("courses")
    .update({ klausur_info: info || null, klausur_datum: /^\d{4}-\d{2}-\d{2}$/.test(datum) ? datum : null })
    .eq("id", String(form.get("kurs_id")));
  revalidatePath("/", "layout");
}

export async function sofortBearbeiten(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user || istMitglied(user)) return;
  const { count } = await supabase.from("lernthemen").select("id", { count: "exact", head: true }).eq("sofort", true).eq("status", "wartet");
  if ((count ?? 0) >= 2) redirect("/lernen?hinweis=sofort-voll");
  await supabase.from("lernthemen").update({ sofort: true }).eq("id", String(form.get("id"))).eq("status", "wartet");
  revalidatePath("/lernen");
}

export async function nochmal(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user || istMitglied(user)) return;
  await supabase.from("lernthemen").update({ status: "wartet", versuche: 0, fehler: null }).eq("id", String(form.get("id")));
  revalidatePath("/lernen");
}

export async function themaLoeschen(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user || istMitglied(user)) return;
  await supabase.from("lernthemen").delete().eq("id", String(form.get("id")));
  revalidatePath("/", "layout");
  redirect("/lernen");
}

export async function antwortSpeichern(themaId: string, art: "katalog" | "aufgabe", nr: number, afb: number, bewertung: string): Promise<AntwortErgebnis> {
  const { supabase, user } = await requireUser();
  if (!user || !["richtig", "teilweise", "falsch"].includes(bewertung)) return { ok: false };
  const { error } = await supabase.from("antworten").insert({ user_id: user.id, thema_id: themaId, art, nr, afb, bewertung });
  if (error) {
    console.error("Antwort nicht gespeichert:", error.message);
    return { ok: false };
  }
  // Spiel-Extras dürfen das Speichern nie kaputt machen
  const [combo, fund] = await Promise.all([
    comboPruefen(supabase, user.id, bewertung).catch(() => null),
    bewertung === "richtig" ? fundPruefen(supabase, user.id, { themaId }).catch(() => null) : null,
  ]);
  return { ok: true, ...(combo ?? {}), fund };
}

/**
 * Antwort in einer festen Probeklausur (z. B. „gvwl:3“, Aufgabe 7). Zählt wie eine normale Frage:
 * Tagesziel und Glücksrad, Serie, XP, Rangliste und Abzeichen (über karten_antworten), Combo und Sammel-Funde.
 */
export async function probeAntwortSpeichern(klausur: string, nr: number, kursId: string | null, bewertung: string): Promise<AntwortErgebnis> {
  const { supabase, user } = await requireUser();
  const aufgabe = Math.round(Number(nr));
  if (!user || !FEST_THEMA.test(klausur) || !Number.isInteger(aufgabe) || aufgabe < 0 || aufgabe > 99 || !["richtig", "teilweise", "falsch"].includes(bewertung)) return { ok: false };
  const { error } = await supabase
    .from("karten_antworten")
    .insert({ user_id: user.id, quelle: "probe", schluessel: `probe:${klausur}:${aufgabe}`, course_id: kursId || null, bewertung });
  if (error) {
    console.error("Probeklausur-Antwort nicht gespeichert:", error.message);
    return { ok: false };
  }
  const [combo, fund] = await Promise.all([
    comboPruefen(supabase, user.id, bewertung).catch(() => null),
    bewertung === "richtig" && kursId ? fundPruefen(supabase, user.id, { kursId }).catch(() => null) : null,
  ]);
  return { ok: true, ...(combo ?? {}), fund };
}

/** Combo: richtige Antworten am Stück (heute). Ab 10 gibt's Bonus-XP, gesammelt in einem Ereignis pro Tag. */
async function comboPruefen(supabase: Db, userId: string, bewertung: string) {
  if (bewertung !== "richtig") return { combo: 0, multi: 1, bonus: 0 };
  const heute = tagKey(new Date());
  const ab = tagStart(heute).toISOString();
  // normale Fragen und Probeklausur-Aufgaben zählen gemeinsam, neueste zuerst
  const [{ data }, { data: probe }] = await Promise.all([
    supabase.from("antworten").select("bewertung, created_at").eq("user_id", userId).gte("created_at", ab).order("created_at", { ascending: false }).limit(60),
    supabase.from("karten_antworten").select("bewertung, created_at").eq("user_id", userId).eq("quelle", "probe").gte("created_at", ab).order("created_at", { ascending: false }).limit(60),
  ]);
  const alle = [...(data ?? []), ...(probe ?? [])].sort((a, b) => Date.parse(b.created_at as string) - Date.parse(a.created_at as string));
  const serie = comboSerie(alle.map((x) => x.bewertung as string));
  const bonus = comboBonus(serie);
  if (bonus > 0) {
    const schluessel = `combo:${heute}`;
    const { data: e } = await supabase.from("spiel_ereignisse").select("id, xp, text").eq("user_id", userId).eq("schluessel", schluessel).maybeSingle();
    const rekord = Math.max(serie, Number(e?.text ?? 0) || 0);
    if (e) await supabase.from("spiel_ereignisse").update({ xp: e.xp + bonus, text: String(rekord), titel: `⚡ Combo-Bonus (Rekord heute: ${rekord} am Stück)` }).eq("id", e.id);
    else
      await supabase
        .from("spiel_ereignisse")
        .insert({ user_id: userId, art: "combo", schluessel, emoji: "⚡", titel: `⚡ Combo-Bonus (Rekord heute: ${rekord} am Stück)`, text: String(rekord), xp: bonus, gesehen: true, feed: false });
  }
  return { combo: serie, multi: comboMulti(serie), bonus };
}

/** Sammel-Item finden (4 % je richtige Antwort, passend zum Fach). Doppelte geben Münzen. */
async function fundPruefen(supabase: Db, userId: string, wo: { themaId: string } | { kursId: string }) {
  if (Math.random() >= FUND_CHANCE) return null;
  let kurs = "";
  if ("themaId" in wo) {
    const { data: t } = await supabase.from("lernthemen").select("courses(name)").eq("id", wo.themaId).maybeSingle();
    kurs = (t as unknown as { courses: { name: string } | null } | null)?.courses?.name ?? "";
  } else {
    const { data: c } = await supabase.from("courses").select("name").eq("id", wo.kursId).maybeSingle();
    kurs = c?.name ?? "";
  }
  const fach = sammelFachVon(kurs);
  if (!fach) return null;
  const item = fundZiehen(fach.key, Math.random(), Math.random());
  if (!item) return null;
  const { count } = await supabase.from("spiel_funde").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("art", "sammel").contains("inhalt", { id: item.id });
  const doppelt = (count ?? 0) > 0;
  const muenzen = doppelt ? SELTENHEIT[item.seltenheit].doppelt : 0;
  const { error } = await supabase.from("spiel_funde").insert({ user_id: userId, art: "sammel", schluessel: `sammel:${Date.now()}:${item.id}`, inhalt: { id: item.id }, muenzen });
  return error ? null : { ...item, doppelt, muenzen };
}

/** "Wo steht das?": passende Stelle der Zusammenfassung zu einer Frage (HTML des Abschnitts + Sprungmarke) */
export async function stelleFinden(themaId: string, frage: string, antwort: string, abschnitt?: string) {
  const { supabase } = await requireUser();
  const { data: t } = await supabase.from("lernthemen").select("id, titel, zusammenfassung").eq("id", themaId).maybeSingle();
  if (!t?.zusammenfassung) return null;
  const a = findeStelle(t.zusammenfassung, frage, antwort, abschnitt);
  const titel = schoenerTitel(t.titel, t.zusammenfassung);
  if (!a) return { titel, link: `/lernen/${t.id}?tab=zusammenfassung`, html: null, abschnitt: null };
  return {
    titel,
    abschnitt: a.titel,
    link: `/lernen/${t.id}?tab=zusammenfassung#${a.id}`,
    html: markdown(`${"#".repeat(a.ebene)} ${a.titel}\n${a.text}`).replace(/<h([23]) id="[^"]*">/, "<h$1>"),
  };
}

/** "Frage ist falsch oder unklar" melden; der Lernlauf korrigiert die Frage. */
export async function frageMelden(themaId: string, art: "katalog" | "aufgabe", nr: number, text: string) {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false };
  const { error } = await supabase.from("meldungen").insert({ user_id: user.id, thema_id: themaId, art, nr, text: text.trim().slice(0, 1000) || null });
  if (error) console.error("Meldung nicht gespeichert:", error.message);
  return { ok: !error };
}

/** Lernzeit mitschreiben (wird von der Seite jede Minute aufgerufen, solange aktiv gelernt wird) */
export async function lernzeitPlus(kursId: string, sekunden: number) {
  const { supabase, user } = await requireUser();
  if (!user || !kursId) return;
  await supabase.rpc("lernzeit_plus", { p_kurs: kursId, p_sek: Math.round(sekunden) });
}

/** Alle Altklausuren eines Kurses einreihen: je Termin ein Lernthema (Aufgaben mit Lösung, nach Vorlesung sortiert). */
export async function altklausurenEinreihen(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user || istMitglied(user)) return; // Mitglieder lesen nur mit, die Warteschlange gehört dem Besitzer
  const kursId = String(form.get("kurs_id"));
  const { data: kurs } = await supabase.from("courses").select("id, name").eq("id", kursId).single();
  if (!kurs) return;
  const { data: mats } = await supabase.from("materials").select("id, ordner, dateiname").eq("course_id", kursId).limit(1000);
  const termine = altklausurTermine(mats ?? []);
  if (!termine.length) return;
  const klausurAm = await klausurDatum(supabase, kurs.name);
  await supabase.from("lernthemen").upsert(
    termine.map((t) => ({ user_id: user.id, material_id: t.haupt.id, course_id: kursId, titel: t.titel, klausur_am: klausurAm, art: "altklausur" })),
    { onConflict: "user_id,material_id", ignoreDuplicates: true },
  );
  revalidatePath("/", "layout");
}

/**
 * Fach von Hand als erledigt markieren oder wieder aktivieren (z. B. für eine Nachklausur). Pro Person,
 * gespeichert in user_settings.notenrechner unter "_faecher" (src/lib/erledigt.ts). "auto" nimmt die Wahl zurück.
 */
export async function fachSchalten(formData: FormData) {
  const { supabase, user } = await requireUser();
  const kursId = String(formData.get("kurs_id") ?? "");
  const wert = String(formData.get("wert") ?? "");
  if (!user || !/^[0-9a-f-]{36}$/i.test(kursId) || !["aktiv", "erledigt", "auto"].includes(wert)) return;
  const { data } = await supabase.from("user_settings").select("notenrechner").eq("user_id", user.id).maybeSingle();
  const alt = ((data?.notenrechner ?? {}) as Record<string, unknown>) || {};
  const schalter = { ...((alt[SCHALTER_KEY] ?? {}) as FachSchalter) };
  if (wert === "auto") delete schalter[kursId];
  else schalter[kursId] = wert as "aktiv" | "erledigt";
  alt[SCHALTER_KEY] = schalter;
  const { error } = await supabase.from("user_settings").upsert({ user_id: user.id, notenrechner: alt }, { onConflict: "user_id" });
  if (error) console.error("Fach-Schalter nicht gespeichert:", error.message);
  revalidatePath("/lernen");
  revalidatePath("/");
}
