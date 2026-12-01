import type { SupabaseClient } from "@supabase/supabase-js";
import { baueVerlinker, type BegriffKurz, type Eintrag, type Verlinker } from "./glossar.ts";

/** Alle Begriffe (Name + Synonyme) zum Verlinken. Ohne Tabelle (Migration 0014 fehlt) einfach keine Links. */
export async function ladeVerlinker(supabase: SupabaseClient): Promise<Verlinker> {
  const { data, error } = await supabase.from("glossar").select("slug, begriff, synonyme").limit(5000);
  if (error || !data) return null;
  return baueVerlinker(data as BegriffKurz[]);
}

export async function ladeGlossar(supabase: SupabaseClient): Promise<Eintrag[]> {
  const { data, error } = await supabase.from("glossar").select("id, slug, begriff, synonyme, kurz, definition, faecher, themen").limit(5000);
  if (error || !data) return [];
  return (data as Eintrag[]).sort((a, b) => a.begriff.localeCompare(b.begriff, "de"));
}
