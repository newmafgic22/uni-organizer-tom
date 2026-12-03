"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { pruefeEigene, type Quelle } from "@/lib/karteikarten";

const QUELLEN: Quelle[] = ["begriff", "ki", "eigen"];

/** Eine Karteikarte bewerten (zählt für Lernkartei, XP, Tagesziel) */
export async function karteBewerten(quelle: Quelle, schluessel: string, courseId: string | null, bewertung: "richtig" | "teilweise" | "falsch") {
  const { supabase, user } = await requireUser();
  if (!user || !QUELLEN.includes(quelle) || !["richtig", "teilweise", "falsch"].includes(bewertung) || !schluessel.startsWith(`${quelle}:`)) return { ok: false };
  const { error } = await supabase.from("karten_antworten").insert({ user_id: user.id, quelle, schluessel: schluessel.slice(0, 200), course_id: courseId, bewertung });
  if (error) console.error("Karteikarte nicht gespeichert:", error.message);
  return { ok: !error };
}

/** Eigene Karte anlegen (ohne id) oder ändern */
export async function eigeneSpeichern(id: string | null, courseId: string | null, vorne: string, hinten: string) {
  const { supabase, user } = await requireUser();
  if (!user) return { fehler: "Nicht angemeldet." };
  const p = pruefeEigene(vorne, hinten);
  if ("fehler" in p) return { fehler: p.fehler };
  const zeile = { vorne: p.vorne, hinten: p.hinten, course_id: courseId || null };
  const { error } = id
    ? await supabase.from("eigene_karten").update({ ...zeile, updated_at: new Date().toISOString() }).eq("id", id).eq("user_id", user.id)
    : await supabase.from("eigene_karten").insert({ ...zeile, user_id: user.id });
  if (error) return { fehler: "Speichern hat nicht geklappt. Versuch es gleich nochmal." };
  revalidatePath("/lernen/karteikarten", "layout");
  return { ok: true };
}

export async function eigeneLoeschen(id: string) {
  const { supabase, user } = await requireUser();
  if (!user) return { fehler: "Nicht angemeldet." };
  const { error } = await supabase.from("eigene_karten").delete().eq("id", id).eq("user_id", user.id);
  if (error) return { fehler: "Löschen hat nicht geklappt." };
  revalidatePath("/lernen/karteikarten", "layout");
  return { ok: true };
}
