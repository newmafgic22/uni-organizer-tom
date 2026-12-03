"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { ladeSpielstand } from "@/lib/spielDaten";
import { artikel, besitzt, kaufbar, vorrat, type Kauf } from "@/lib/shop";
import { plusTage, tagKey, tagStart } from "@/lib/zeit";
import { SERIE_MIN } from "@/lib/gruppe";

/** Artikel kaufen. ziel: Fach-ID bei Boss-Items. Serien-Schutz gilt immer für gestern. */
export async function kaufen(id: string, ziel?: string): Promise<{ ok: boolean; fehler?: string }> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false };
  const a = artikel(id);
  if (!a) return { ok: false, fehler: "Gibt es nicht." };
  if (a.exklusiv) return { ok: false, fehler: "Gibt es nur aus der Tagesbox." };
  if (a.expedition) return { ok: false, fehler: "Gibt es nur als Belohnung der Team-Expedition." };
  if (a.meilenstein) return { ok: false, fehler: `Gibt es geschenkt ab Level ${a.meilenstein}.` };
  if (!kaufbar(a, tagKey(new Date()))) return { ok: false, fehler: "Das Event ist vorbei." };
  const st = await ladeSpielstand(supabase, user.id);
  if (!st) return { ok: false, fehler: "Gerade nicht möglich." };
  const k = st.konten.get(user.id);
  if (!k || k.frei < a.preis) return { ok: false, fehler: `Zu wenig Münzen (${k?.frei ?? 0} frei, ${a.preis} nötig).` };
  if (!a.verbrauch && besitzt(st.kaeufe, user.id, a.id)) return { ok: false, fehler: "Hast du schon." };
  let z: string | null = null;
  if (a.kategorie === "schutz") {
    const gestern = plusTage(tagKey(new Date()), -1);
    const { count } = await supabase
      .from("antworten")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", tagStart(gestern).toISOString())
      .lt("created_at", tagStart(plusTage(gestern, 1)).toISOString());
    if ((count ?? 0) >= SERIE_MIN) return { ok: false, fehler: "Gestern hast du genug gelernt, deine Serie ist sicher." };
    if (st.kaeufe.some((x) => x.user_id === user.id && x.artikel === "schutz" && x.ziel === gestern)) return { ok: false, fehler: "Gestern ist schon geschützt." };
    z = gestern;
  }
  if (a.kategorie === "boss") {
    if (!ziel || !st.bosse.some((b) => b.fach.id === ziel && !b.stand.besiegt)) return { ok: false, fehler: "Diesen Boss gibt es gerade nicht." };
    z = ziel;
  }
  const sofort = a.kategorie === "schutz" || a.kategorie === "boss";
  const { error } = await supabase.from("shop_kaeufe").insert({ user_id: user.id, artikel: a.id, preis: a.preis, ziel: z, verbraucht_at: sofort ? new Date().toISOString() : null });
  if (error) return { ok: false, fehler: "Kauf hat nicht geklappt." };
  if (a.kategorie === "boss") {
    const boss = st.bosse.find((b) => b.fach.id === z);
    await supabase.from("spiel_ereignisse").insert({
      user_id: user.id,
      art: "boss",
      schluessel: `item:${Date.now()}`,
      emoji: a.emoji,
      titel: `${a.name} auf ${boss?.name ?? "den Boss"}: +${a.schaden} Treffer`,
      text: boss?.fach.name ?? null,
      gesehen: true,
    });
  }
  revalidatePath("/shop");
  revalidatePath("/duell");
  revalidatePath("/profil");
  return { ok: true };
}

/** Joker im Quizduell einsetzen (vor dem Einloggen der Antwort) */
export async function jokerEinsetzen(duellId: string, idx: number, art: string): Promise<{ ok: boolean; fehler?: string }> {
  const { supabase, user } = await requireUser();
  if (!user || !["joker-5050", "joker-zeit", "joker-doppelt"].includes(art)) return { ok: false };
  const { data: d } = await supabase.from("duelle").select("id, von, gegen, modus, status").eq("id", duellId).maybeSingle();
  if (!d || d.status !== "laeuft" || ![d.von, d.gegen].includes(user.id)) return { ok: false, fehler: "Duell läuft nicht." };
  if (art === "joker-zeit" && d.modus === "live") return { ok: false, fehler: "Extra-Zeit gibt es nur bei Herausforderungen." };
  const { data: schon } = await supabase.from("duell_antworten").select("idx").eq("duell_id", duellId).eq("user_id", user.id).eq("idx", idx).maybeSingle();
  if (schon) return { ok: false, fehler: "Schon geantwortet." };
  const { data: kz } = await supabase.from("shop_kaeufe").select("*").eq("user_id", user.id).eq("artikel", art);
  const liste = (kz ?? []) as Kauf[];
  if (liste.some((k) => k.ziel === `${duellId}:${idx}`)) return { ok: true };
  if (!vorrat(liste, user.id, art)) return { ok: false, fehler: "Kein Joker mehr. Im Shop nachkaufen." };
  const frei = liste.find((k) => !k.verbraucht_at)!;
  const { error } = await supabase.from("shop_kaeufe").update({ verbraucht_at: new Date().toISOString(), ziel: `${duellId}:${idx}` }).eq("id", frei.id).is("verbraucht_at", null);
  return { ok: !error };
}
