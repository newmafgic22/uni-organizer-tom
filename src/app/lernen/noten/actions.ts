"use server";
import { requireUser } from "@/lib/supabase/server";

export type NotenEinstellung = { max?: number; bonus?: number; ziel?: number; bestehen?: number };

/** Notenrechner-Werte je Fach speichern (privat, user_settings.notenrechner) */
export async function notenrechnerSpeichern(fach: string, e: NotenEinstellung) {
  const { supabase, user } = await requireUser();
  if (!user || !fach) return { ok: false };
  const { data } = await supabase.from("user_settings").select("notenrechner").eq("user_id", user.id).maybeSingle();
  const alt = ((data?.notenrechner ?? {}) as Record<string, NotenEinstellung>) || {};
  const zahl = (v: unknown, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : undefined);
  alt[fach.slice(0, 80)] = { max: zahl(e.max, 1, 500), bonus: zahl(e.bonus, 0, 100), ziel: zahl(e.ziel, 1, 4), bestehen: zahl(e.bestehen, 1, 99) };
  const { error } = await supabase.from("user_settings").upsert({ user_id: user.id, notenrechner: alt }, { onConflict: "user_id" });
  return { ok: !error };
}
