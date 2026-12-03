"use server";
import { requireUser } from "@/lib/supabase/server";

/** Lern-Timer starten: die Gruppe sieht „lernt gerade …“ */
export async function timerStart(kursId: string | null, fach: string, minuten: number) {
  const { supabase, user } = await requireUser();
  if (!user) return { id: null };
  // alte, nie beendete Einheiten schließen
  await supabase.from("lernsessions").update({ status: "abgebrochen", ende: new Date().toISOString() }).eq("user_id", user.id).eq("status", "laeuft");
  const { data, error } = await supabase
    .from("lernsessions")
    .insert({ user_id: user.id, course_id: kursId || null, fach: fach.slice(0, 60) || null, minuten: Math.min(180, Math.max(1, Math.round(minuten))) })
    .select("id")
    .single();
  if (error) console.error("Lern-Timer:", error.message);
  return { id: (data?.id as string) ?? null };
}

/** Einheit beenden. Fertig = volle Zeit gelernt → XP (1 XP pro Minute) */
export async function timerEnde(id: string, fertig: boolean) {
  const { supabase, user } = await requireUser();
  if (!user || !id) return { xp: 0 };
  const { data: s } = await supabase.from("lernsessions").select("id, start, minuten, fach, status").eq("id", id).eq("user_id", user.id).maybeSingle();
  if (!s || s.status !== "laeuft") return { xp: 0 };
  const gelernt = (Date.now() - Date.parse(s.start)) / 60000;
  const voll = fertig && gelernt >= s.minuten * 0.9;
  await supabase.from("lernsessions").update({ status: voll ? "fertig" : "abgebrochen", ende: new Date().toISOString() }).eq("id", id);
  if (!voll) return { xp: 0 };
  const xp = Math.round(s.minuten);
  await supabase.from("spiel_ereignisse").insert({
    user_id: user.id,
    art: "pomodoro",
    schluessel: `pomo:${id}`,
    emoji: "🍅",
    titel: `${s.minuten} Minuten konzentriert gelernt${s.fach ? ` (${s.fach})` : ""}`,
    xp,
  });
  return { xp };
}
