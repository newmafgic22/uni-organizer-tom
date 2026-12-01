"use server";
import { requireUser } from "@/lib/supabase/server";
import { NEUESTE_ID } from "@/lib/neuigkeiten";

/** „Was ist neu“ als gesehen merken (gilt auf allen Geräten) */
export async function neuigkeitenGesehen() {
  const { supabase, user } = await requireUser();
  if (!user || !NEUESTE_ID) return;
  await supabase.from("user_settings").upsert({ user_id: user.id, neuigkeiten_gesehen: NEUESTE_ID }, { onConflict: "user_id" });
}
