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

/** Seitenweise laden (die Datenbank gibt max. 1000 Zeilen pro Abruf): erste Seite allein,
 *  ist sie voll, kommen die nächsten immer zu viert gleichzeitig statt nacheinander. */
async function alleSeiten<T>(seite: (von: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  const erste = await seite(0);
  if (erste.error || !erste.data) return out;
  out.push(...(erste.data as T[]));
  if ((erste.data as T[]).length < 1000) return out;
  for (let von = 1000; von < 100_000; von += 4000) {
    const teile = await Promise.all([0, 1, 2, 3].map((i) => seite(von + i * 1000)));
    for (const t of teile) {
      if (t.error || !t.data) return out;
      out.push(...(t.data as T[]));
      if ((t.data as T[]).length < 1000) return out;
    }
  }
  return out;
}

/** Letzte Bewertung je Person und Frage */
export function ladeLetzte(supabase: SupabaseClient, themen: string[] | null = null): Promise<Letzte[]> {
  return alleSeiten<Letzte>((von) => supabase.rpc("gruppe_letzte", { p_themen: themen }).range(von, von + 999));
}

export function ladeRpcSeiten<T>(supabase: SupabaseClient, fn: string, args: Record<string, unknown>): Promise<T[]> {
  return alleSeiten<T>((von) => supabase.rpc(fn, args).range(von, von + 999));
}
