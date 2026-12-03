// Laden der Gruppendaten (Tom + Fynn) über die Datenbank-Funktionen aus 0016_duell.sql.
import type { SupabaseClient } from "@supabase/supabase-js";
import { anzeigeName, type Letzte, type Mitglied } from "@/lib/gruppe";

export async function ladeMitglieder(supabase: SupabaseClient, ichId: string): Promise<Mitglied[]> {
  const { data, error } = await supabase.rpc("gruppe_mitglieder");
  if (error || !data) return [];
  const liste = (data as { id: string; vorname: string | null; email: string | null; besitzer: boolean; zuletzt: string | null }[]).map((m) => ({
    id: m.id,
    name: anzeigeName(m),
    ich: m.id === ichId,
    besitzer: m.besitzer,
    zuletzt: m.zuletzt,
  }));
  // ich zuerst, dann Besitzer, dann nach Name
  return liste.sort((a, b) => Number(b.ich) - Number(a.ich) || Number(b.besitzer) - Number(a.besitzer) || a.name.localeCompare(b.name));
}

/** Letzte Bewertung je Person und Frage (seitenweise, die Datenbank gibt max. 1000 Zeilen pro Abruf) */
export async function ladeLetzte(supabase: SupabaseClient, themen: string[] | null = null): Promise<Letzte[]> {
  const out: Letzte[] = [];
  for (let von = 0; von < 100_000; von += 1000) {
    const { data, error } = await supabase.rpc("gruppe_letzte", { p_themen: themen }).range(von, von + 999);
    if (error || !data) break;
    out.push(...(data as Letzte[]));
    if (data.length < 1000) break;
  }
  return out;
}

export async function ladeRpcSeiten<T>(supabase: SupabaseClient, fn: string, args: Record<string, unknown>): Promise<T[]> {
  const out: T[] = [];
  for (let von = 0; von < 100_000; von += 1000) {
    const { data, error } = await supabase.rpc(fn, args).range(von, von + 999);
    if (error || !data) break;
    out.push(...(data as T[]));
    if (data.length < 1000) break;
  }
  return out;
}
