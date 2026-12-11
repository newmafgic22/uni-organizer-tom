// Laden der Prüfungs-Simulationen der ganzen Gruppe (Tom + Fynn sehen sich gegenseitig, Regel "Gruppe liest Simulationen").
import type { SupabaseClient } from "@supabase/supabase-js";
import { ladeFaecher } from "@/lib/gliederung";
import { kurz } from "@/lib/farben";
import { kurzTitel } from "@/lib/lernen";
import { festNachThema } from "@/lib/festeKlausuren";
import { simZeile, type SimDetailGespeichert, type SimZeile } from "@/lib/simVerlauf";
import { ladeMitglieder } from "@/lib/gruppeDaten";

export type FachInfo = { id: string; name: string; kurz: string };

/** Farben je Person: folgen der Person, nicht dem Rang (Besitzer zuerst, dann nach Name). Hell/dunkel geprüft. */
export const PERSON_FARBEN = [
  { hell: "#257de0", dunkel: "#338ced" },
  { hell: "#f47230", dunkel: "#e76624" },
  { hell: "#00b894", dunkel: "#00a888" },
  { hell: "#f2a600", dunkel: "#d28e05" },
];

export async function ladeSimVerlauf(supabase: SupabaseClient, ichId: string) {
  const [faecher, mitglieder, sims] = await Promise.all([ladeFaecher(supabase).catch(() => []), ladeMitglieder(supabase, ichId), ladeSims(supabase)]);
  const fachVonKurs = new Map<string, FachInfo>();
  for (const f of faecher) for (const k of f.kursIds) fachVonKurs.set(k, { id: f.id, name: f.name, kurz: kurz(f.name) });
  const personen = mitglieder.length ? mitglieder : [{ id: ichId, name: "Du", ich: true, besitzer: true, zuletzt: null }];
  const farbOrdnung = [...personen].sort((a, b) => Number(b.besitzer) - Number(a.besitzer) || a.name.localeCompare(b.name));
  const farbe = new Map(farbOrdnung.map((p, i) => [p.id, PERSON_FARBEN[i % PERSON_FARBEN.length]]));
  const themen = await ladeThemenTitel(supabase, sims);
  const fachVon = (s: SimZeile) => (s.course_id ? fachVonKurs.get(s.course_id) ?? null : null);
  return {
    sims,
    personen: personen.map((p) => ({ ...p, farbe: farbe.get(p.id) ?? PERSON_FARBEN[0] })),
    fachVon,
    fachName: (s: SimZeile) => fachVon(s)?.kurz ?? null,
    themaVon: (d: SimDetailGespeichert) => themaName(d, themen),
  };
}

export async function ladeSims(supabase: SupabaseClient, filter?: { id?: string }): Promise<SimZeile[]> {
  let q = supabase.from("simulationen").select("id, user_id, course_id, runde_id, created_at, minuten, dauer_sek, punkte, gesamt, note, details").order("created_at", { ascending: false });
  if (filter?.id) q = q.eq("id", filter.id);
  const { data, error } = await q.limit(1000);
  if (error) console.error("Simulationen nicht geladen:", error.message);
  return ((data ?? []) as Record<string, unknown>[]).map(simZeile);
}

/** Titel der Lernthemen, aus denen gemischte Simulationen Fragen gezogen haben */
export async function ladeThemenTitel(supabase: SupabaseClient, sims: SimZeile[]) {
  const ids = [...new Set(sims.flatMap((s) => s.details.map((d) => d.t)).filter((t) => t && !festNachThema(t)))];
  const titel = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 150) {
    const { data } = await supabase.from("lernthemen").select("id, titel").in("id", ids.slice(i, i + 150));
    for (const t of (data ?? []) as { id: string; titel: string }[]) titel.set(t.id, kurzTitel(t.titel));
  }
  return titel;
}

/** Thema einer Frage: bei festen Klausuren das Thema der Aufgabe ("Mikro · Elastizität"), sonst das Lernthema */
export function themaName(d: SimDetailGespeichert, titel: Map<string, string>): string | null {
  const fest = festNachThema(d.t);
  if (fest) return fest.klausur.aufgaben[d.n]?.t ?? null;
  return titel.get(d.t) ?? null;
}

/** "GVWL Probeklausur 3" oder null bei gemischten Fragen */
export function festeTitel(t: string): string | null {
  const f = festNachThema(t);
  return f ? f.klausur.titel : null;
}
