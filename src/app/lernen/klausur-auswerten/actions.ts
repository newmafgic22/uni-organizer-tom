"use server";
import { requireUser } from "@/lib/supabase/server";
import { KLAUSUR_2026_ID, eintragSaeubern, type Eintrag } from "@/lib/gvwlKlausur2026";

/**
 * Eigene Antworten aus der echten Klausur speichern (pro Person, privat).
 * Liegt in user_settings.notenrechner unter "_klausur:<id>" (privates JSON der Person, keine Migration nötig);
 * der Notenrechner liest dort nur die Kurznamen der Fächer.
 */
export async function klausurEintragSpeichern(eintrag: Eintrag): Promise<{ ok: boolean }> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false };
  const sauber = eintragSaeubern(eintrag);
  const { data } = await supabase.from("user_settings").select("notenrechner").eq("user_id", user.id).maybeSingle();
  const alt = ((data?.notenrechner ?? {}) as Record<string, unknown>) || {};
  alt[`_klausur:${KLAUSUR_2026_ID}`] = { ...sauber, zeit: new Date().toISOString() };
  const { error } = await supabase.from("user_settings").upsert({ user_id: user.id, notenrechner: alt }, { onConflict: "user_id" });
  if (error) console.error("Klausur-Eintrag nicht gespeichert:", error.message);
  return { ok: !error };
}
