"use server";
import { requireUser } from "@/lib/supabase/server";
import { eintragSaeubern, type Eintrag } from "@/lib/gvwlKlausur2026";
import { AUSWERT_KLAUSUREN, eintragSchluessel } from "@/lib/klausurAuswertung";

/**
 * Eigene Antworten aus der echten Klausur speichern (pro Person, privat, solange nicht "geteilt" für den Klausur-Vergleich).
 * Liegt in user_settings.notenrechner unter "_klausur:<id>" (privates JSON der Person, keine Migration nötig);
 * der Notenrechner liest dort nur die Kurznamen der Fächer.
 */
export async function klausurEintragSpeichern(klausurId: string, eintrag: Eintrag): Promise<{ ok: boolean }> {
  const { supabase, user } = await requireUser();
  const klausur = AUSWERT_KLAUSUREN.find((k) => k.id === klausurId);
  if (!user || !klausur) return { ok: false };
  const sauber = eintragSaeubern(eintrag, klausur.aufgaben);
  const { data } = await supabase.from("user_settings").select("notenrechner").eq("user_id", user.id).maybeSingle();
  const alt = ((data?.notenrechner ?? {}) as Record<string, unknown>) || {};
  alt[eintragSchluessel(klausur.id)] = { ...sauber, zeit: new Date().toISOString() };
  const { error } = await supabase.from("user_settings").upsert({ user_id: user.id, notenrechner: alt }, { onConflict: "user_id" });
  if (error) console.error("Klausur-Eintrag nicht gespeichert:", error.message);
  return { ok: !error };
}
