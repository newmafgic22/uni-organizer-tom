"use server";
import { requireUser } from "@/lib/supabase/server";

/** Willkommens-Tour als gesehen merken */
export async function hilfeGesehen() {
  const { supabase, user } = await requireUser();
  if (!user) return;
  await supabase.from("user_settings").upsert({ user_id: user.id, hilfe_gesehen: true }, { onConflict: "user_id" });
}
