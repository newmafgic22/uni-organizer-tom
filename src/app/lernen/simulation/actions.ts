"use server";
import { requireUser } from "@/lib/supabase/server";
import { simErgebnis, simXp, type SimBewertung } from "@/lib/simulation";
import { noteText } from "@/lib/noten";
import { probeAuswahl } from "@/lib/probeklausur";
import type { KatalogFrage } from "@/lib/lernen";
import { fachVon, ladeFaecher } from "@/lib/gliederung";
import { FEST_THEMA, festeKlausur, festesFach } from "@/lib/festeKlausuren";
import { antwortSauber } from "@/lib/simVerlauf";

export type SimDetail = { t: string; n: number; art: "katalog" | "aufgabe"; afb: number; b: SimBewertung; max: number; p?: number; a?: number[] | string; kf?: string };

/** Ergebnis speichern: Simulation + Antworten (zählen für Fortschritt und Rangliste) + XP */
export async function simulationSpeichern(p: { kursId: string; rundeId?: string | null; minuten: number; dauerSek: number; details: SimDetail[]; fach: string }) {
  const { supabase, user } = await requireUser();
  if (!user || !p.details.length) return { ok: false as const };
  const details = p.details.slice(0, 80).map((d) => {
    // feste Klausuren: Aufgaben mit bis zu 9 Punkten, bei Kreuz-Aufgaben die genau erreichten Punkte
    const fest = FEST_THEMA.test(String(d.t));
    const max = Math.min(fest ? 9 : 3, Math.max(1, Math.round(d.max) || 1));
    const a = antwortSauber(d.a);
    return {
    t: String(d.t),
    n: Math.round(d.n),
    art: d.art === "aufgabe" ? ("aufgabe" as const) : ("katalog" as const),
    afb: Math.min(3, Math.max(1, Math.round(d.afb) || 1)),
    b: (["richtig", "teilweise", "falsch"].includes(d.b) ? d.b : "falsch") as SimBewertung,
    max,
    ...(fest && typeof d.p === "number" && Number.isFinite(d.p) ? { p: Math.min(max, Math.max(0, Math.round(d.p))) } : {}),
    // eigene Antwort und KI-Rückmeldung für den Verlauf (jeden Versuch später ansehen)
    ...(a !== undefined ? { a } : {}),
    ...(typeof d.kf === "string" && d.kf.trim() ? { kf: d.kf.trim().slice(0, 600) } : {}),
    };
  });
  const e = simErgebnis(details);
  const { data, error } = await supabase
    .from("simulationen")
    .insert({
      user_id: user.id,
      course_id: p.kursId || null,
      runde_id: p.rundeId || null,
      minuten: Math.round(p.minuten),
      dauer_sek: Math.max(0, Math.round(p.dauerSek)),
      punkte: e.punkte,
      gesamt: e.gesamt,
      note: e.note,
      details,
    })
    .select("id")
    .single();
  if (error) {
    console.error("Simulation nicht gespeichert:", error.message);
    return { ok: false as const };
  }
  const mitThema = details.filter((d) => d.t && !FEST_THEMA.test(d.t));
  if (mitThema.length) await supabase.from("antworten").insert(mitThema.map((d) => ({ user_id: user.id, thema_id: d.t, art: d.art, nr: d.n, afb: d.afb, bewertung: d.b })));
  // feste Probeklausuren haben kein Lernthema: zählen trotzdem wie normale Fragen (Tagesziel, Glücksrad, XP, Rangliste)
  const fest = details.filter((d) => FEST_THEMA.test(d.t) && d.n >= 0 && d.n <= 99);
  if (fest.length)
    await supabase
      .from("karten_antworten")
      .insert(fest.map((d) => ({ user_id: user.id, quelle: "probe", schluessel: `probe:${d.t}:${d.n}`, course_id: p.kursId || null, bewertung: d.b })))
      .then(({ error }) => error && console.error("Probeklausur-Antworten nicht gespeichert:", error.message));
  const xp = simXp(e.prozent);
  await supabase.from("spiel_ereignisse").insert({
    user_id: user.id,
    art: "simulation",
    schluessel: `sim:${data.id}`,
    emoji: e.note <= 4 ? "📝" : "📄",
    titel: `Prüfungs-Simulation ${p.fach.slice(0, 40)}: ${e.note <= 4 ? `Note ${noteText(e.note)}` : "noch nicht bestanden"}`,
    text: `${Math.round(e.prozent)} % der Punkte`,
    xp,
  });
  return { ok: true as const, id: data.id as string, xp, ...e };
}

/** Gemeinsame Simulation anlegen: Fragen werden einmal gezogen, alle schreiben dieselben */
export async function rundeAnlegen(kursId: string, anzahl: number, minuten: number, nr?: number) {
  const { supabase, user } = await requireUser();
  if (!user) return { fehler: "nicht angemeldet" };
  const { data: k } = await supabase.from("courses").select("id, name, klausur_info").eq("id", kursId).maybeSingle();
  if (!k) return { fehler: "Kurs nicht gefunden" };
  const festFach = festesFach(k.name);
  // zusaetzlich (z. B. WiPäd): ohne Nummer eine zufällige gemeinsame Runde
  if (festFach && (!festFach.zusaetzlich || (nr ?? 0) > 0)) {
    // Fächer mit festen Probeklausuren: alle schreiben dieselbe Klausur im echten Format
    const fest = festeKlausur(festFach, nr ?? 1);
    const { data: r, error } = await supabase
      .from("sim_runden")
      .insert({ von: user.id, course_id: kursId, karten: fest.aufgaben.map((_, i) => ({ t: `${festFach.kuerzel}:${fest.nr}`, n: i })), minuten: festFach.minuten })
      .select("id")
      .single();
    if (error) return { fehler: error.message };
    return { id: r.id as string };
  }
  const fachKurse = fachVon(await ladeFaecher(supabase).catch(() => []), kursId)?.kursIds ?? [kursId];
  const { data } = await supabase.from("lernthemen").select("id, titel, katalog").in("course_id", fachKurse).eq("status", "fertig");
  const themen = (data ?? []).map((t) => ({ id: t.id as string, titel: t.titel as string, katalog: (t.katalog ?? []) as KatalogFrage[] }));
  const { karten } = probeAuswahl(themen, k.klausur_info ?? "", Math.min(60, Math.max(5, anzahl)));
  if (!karten.length) return { fehler: "Keine Fragen" };
  const { data: r, error } = await supabase
    .from("sim_runden")
    .insert({ von: user.id, course_id: kursId, karten: karten.map((x) => ({ t: x.themaId, n: x.nr })), minuten: Math.min(240, Math.max(1, Math.round(minuten))) })
    .select("id")
    .single();
  if (error) return { fehler: error.message };
  return { id: r.id as string };
}

/** Startschuss für alle: in 10 Sekunden geht's los */
export async function rundeStarten(id: string) {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false };
  const { error } = await supabase.from("sim_runden").update({ start_at: new Date(Date.now() + 10_000).toISOString() }).eq("id", id).is("start_at", null);
  return { ok: !error };
}

/** Ergebnisse aller in einer gemeinsamen Runde (für den Vergleich) */
export async function rundenErgebnisse(id: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("simulationen").select("user_id, note, punkte, gesamt, dauer_sek, details").eq("runde_id", id);
  return (data ?? []) as { user_id: string; note: number; punkte: number; gesamt: number; dauer_sek: number; details: { b: SimBewertung }[] }[];
}
