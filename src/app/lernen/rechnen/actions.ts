"use server";
import { requireUser } from "@/lib/supabase/server";

/** Ergebnis einer Rechenaufgabe: Originalaufgaben zählen als Antwort (Fortschritt), Varianten und Formel-Übungen geben XP */
export async function rechnenGespeichert(p: { ref?: { t: string; art: "katalog" | "aufgabe"; n: number; afb: number } | null; bewertung: string; titel: string }) {
  const { supabase, user } = await requireUser();
  if (!user || !["richtig", "teilweise", "falsch"].includes(p.bewertung)) return { ok: false };
  if (p.ref) {
    const { error } = await supabase.from("antworten").insert({ user_id: user.id, thema_id: p.ref.t, art: p.ref.art, nr: p.ref.n, afb: p.ref.afb, bewertung: p.bewertung });
    return { ok: !error };
  }
  const xp = { richtig: 10, teilweise: 5, falsch: 2 }[p.bewertung as "richtig"];
  const { error } = await supabase.from("spiel_ereignisse").insert({
    user_id: user.id,
    art: "rechnen",
    schluessel: `rechnen:${Date.now()}`,
    emoji: "🧮",
    titel: `Rechenaufgabe ${p.bewertung === "richtig" ? "gelöst" : "geübt"}: ${p.titel.slice(0, 60)}`,
    xp,
    feed: false,
  });
  return { ok: !error, xp };
}
