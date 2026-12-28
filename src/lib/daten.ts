import { decrypt } from "@/lib/crypto";
import { holeAlle, istKlausur, type Quelle, type Termin } from "@/lib/ical";
import { klausurFuer } from "@/lib/lernen";
import { tagStart, plusTage } from "@/lib/zeit";
import { schautMitglied, zweittermine } from "@/lib/zweittermine";
import type { SupabaseClient } from "@supabase/supabase-js";

export type QuelleZeile = { id: string; name: string; kind: Quelle; url_encrypted: string };

export async function ladeQuellen(supabase: SupabaseClient, userId?: string) {
  let q = supabase.from("calendar_sources").select("id,name,kind,url_encrypted").order("created_at");
  if (userId) q = q.eq("user_id", userId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as QuelleZeile[];
}

/** userId: wessen Kalender-Quellen (privat); datenId: wessen Kurse/Prüfungen (bei Mitgliedern der Besitzer).
 *  Beide nur im Admin-Kontext (Feed, Sync, Lernlauf) nötig, sonst regelt das die Datenbank (RLS). */
export async function ladeTermine(supabase: SupabaseClient, von: Date, bis: Date, userId?: string, datenId = userId) {
  const quellen = await ladeQuellen(supabase, userId);
  const entschl = quellen.map((q) => ({ name: q.name, kind: q.kind, url: decrypt(q.url_encrypted) }));
  const [r, manuell, angemeldet, mitglied] = await Promise.all([
    holeAlle(entschl, von, bis),
    ladeManuelleKlausuren(supabase, datenId),
    ladeAngemeldetePruefungen(supabase, datenId),
    schautMitglied(supabase, userId, datenId),
  ]);
  // Reihenfolge: Portal2-Kalender, dann Prüfungsanmeldungen aus Portal2 (Sync), dann von Hand eingetragene Termine, dann Zweittermine
  const portal = r.termine.filter(istKlausur);
  const ausAnmeldung = angemeldet.filter((k) => k.start >= von && k.start < bis && !klausurFuer(k.titel.replace(/^Klausur /, ""), portal));
  const bekannt = [...portal, ...ausAnmeldung];
  const vonHand = manuell.filter((k) => k.start >= von && k.start < bis && !klausurFuer(k.titel, bekannt));
  const zweite = zweittermine(mitglied, [...portal, ...angemeldet, ...manuell]).filter((k) => k.start >= von && k.start < bis);
  const termine = [...r.termine, ...ausAnmeldung, ...vonHand, ...zweite].sort((a, b) => a.start.getTime() - b.start.getTime());
  return { ...r, termine, anzahlQuellen: quellen.length };
}

async function ladeManuelleKlausuren(supabase: SupabaseClient, userId?: string): Promise<Termin[]> {
  let q = supabase.from("courses").select("name, klausur_datum").not("klausur_datum", "is", null);
  if (userId) q = q.eq("user_id", userId);
  const { data } = await q;
  const gesehen = new Set<string>();
  const out: Termin[] = [];
  for (const k of (data ?? []) as { name: string; klausur_datum: string }[]) {
    const titel = k.name.replace(/\s*[\[(].*$/, "").trim();
    if (gesehen.has(titel + k.klausur_datum)) continue; // V und Übungsgruppe teilen sich die Klausur
    gesehen.add(titel + k.klausur_datum);
    out.push({
      id: `klausur-${titel}-${k.klausur_datum}`,
      titel: `Klausur ${titel}`,
      start: tagStart(k.klausur_datum),
      ende: tagStart(plusTage(k.klausur_datum, 1)),
      ganztags: true,
      kategorie: "Prüfung",
      quelle: "sonstig",
    });
  }
  return out;
}

/** Prüfungsanmeldungen, die das Sync-Skript aus Portal2 gelesen hat (mit Uhrzeit, Raum und Prüfungsform). */
async function ladeAngemeldetePruefungen(supabase: SupabaseClient, userId?: string): Promise<Termin[]> {
  // Eingeloggt: Sicht "pruefungstermine" (nur Termine, ohne Noten; Mitglieder sehen die des Besitzers)
  let q = supabase.from(userId ? "pruefungen" : "pruefungstermine").select("nummer, titel, beginn, ende, raum, form").eq("angemeldet", true).not("beginn", "is", null);
  if (userId) q = q.eq("user_id", userId);
  const { data, error } = await q;
  if (error) return []; // Tabelle fehlt noch o. Ä.: ohne Anmeldungen weitermachen
  return ((data ?? []) as { nummer: string; titel: string; beginn: string; ende: string | null; raum: string | null; form: string | null }[]).map((p) => {
    const start = new Date(p.beginn);
    const titel = p.titel.replace(/^VL\s+/, "").replace(/\s+[A-Z]?\s*\(KL\)$/, "").trim();
    return {
      id: `pruefung-${p.nummer}`,
      titel: `Klausur ${titel}`,
      start,
      ende: p.ende ? new Date(p.ende) : new Date(start.getTime() + 90 * 60000),
      ganztags: false,
      ort: p.raum ?? undefined,
      beschreibung: p.form ? `Prüfungsform: ${p.form}` : undefined,
      kategorie: "Prüfung",
      quelle: "sonstig",
    };
  });
}
