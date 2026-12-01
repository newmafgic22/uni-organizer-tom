"use server";
import { requireUser } from "@/lib/supabase/server";
import { NEUESTE_ID } from "@/lib/neuigkeiten";

/** Willkommens-Tour als gesehen merken */
export async function hilfeGesehen() {
  const { supabase, user } = await requireUser();
  if (!user) return;
  await supabase.from("user_settings").upsert({ user_id: user.id, hilfe_gesehen: true }, { onConflict: "user_id" });
  // Wer gerade die Tour gesehen hat, braucht danach kein „Was ist neu“ für ältere Updates
  if (NEUESTE_ID) await supabase.from("user_settings").update({ neuigkeiten_gesehen: NEUESTE_ID }).eq("user_id", user.id);
}
