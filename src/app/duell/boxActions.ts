"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { tagKey, tagStart } from "@/lib/zeit";
import { ARTIKEL } from "@/lib/shop";
import { RAD, SKIN_ERSATZ_MUENZEN, radZiehen } from "@/lib/sammeln";

type Db = Awaited<ReturnType<typeof requireUser>>["supabase"];

export type BoxStatus = { fragen: number; ziel: number; offen: boolean; gewinn: { feld: number; text: string } | null };

/** Fragen heute (Abfrage, Altklausuren, Karteikarten und Probeklausuren) gegen das Tagesziel, und ob die Box heute schon geöffnet wurde */
async function status(supabase: Db, userId: string): Promise<BoxStatus> {
  const heute = tagKey(new Date());
  const ab = tagStart(heute).toISOString();
  const [{ count: a }, { count: k }, { data: einst }, { data: box }] = await Promise.all([
    supabase.from("antworten").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", ab),
    supabase.from("karten_antworten").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", ab),
    supabase.from("user_settings").select("tagesziel").eq("user_id", userId).maybeSingle(),
    supabase.from("spiel_funde").select("inhalt").eq("user_id", userId).eq("schluessel", `box:${heute}`).maybeSingle(),
  ]);
  const ziel = (einst as { tagesziel?: number } | null)?.tagesziel ?? 30;
  const i = box?.inhalt as { feld?: string; text?: string } | undefined;
  return {
    fragen: (a ?? 0) + (k ?? 0),
    ziel,
    offen: !!box,
    gewinn: i ? { feld: Math.max(0, RAD.findIndex((f) => f.id === i.feld)), text: i.text ?? "" } : null,
  };
}

export async function boxStatus(): Promise<BoxStatus | null> {
  const { supabase, user } = await requireUser();
  if (!user) return null;
  return status(supabase, user.id).catch(() => null);
}

/** Glücksrad drehen: einmal am Tag, nachdem das Tagesziel geschafft ist. Das Ergebnis bestimmt der Server. */
export async function boxDrehen(): Promise<{ ok: boolean; feld?: number; text?: string; fehler?: string }> {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false };
  const st = await status(supabase, user.id);
  if (st.offen) return { ok: false, fehler: "Heute schon gedreht. Morgen wieder!" };
  if (st.fragen < st.ziel) return { ok: false, fehler: `Erst dein Tagesziel schaffen (${st.fragen}/${st.ziel}).` };

  const heute = tagKey(new Date());
  let idx = radZiehen(Math.random());
  const f = RAD[idx];
  let muenzen = f.muenzen ?? 0;
  let artikelId: string | undefined = f.artikel;
  let text = "";
  if (f.skin) {
    const { data: kz } = await supabase.from("shop_kaeufe").select("artikel").eq("user_id", user.id);
    const hat = new Set((kz ?? []).map((x) => x.artikel as string));
    const offen = ARTIKEL.filter((a) => a.exklusiv && !hat.has(a.id));
    if (offen.length) {
      artikelId = offen[Math.floor(Math.random() * offen.length)].id;
    } else {
      muenzen = SKIN_ERSATZ_MUENZEN;
      text = `Alle Skins schon da: ${muenzen} 🪙`;
    }
  }
  const a = artikelId ? ARTIKEL.find((x) => x.id === artikelId) : undefined;
  if (!text) text = a ? `${a.emoji} ${a.kategorie === "joker" ? `Joker ${a.name}` : a.name}${a.exklusiv ? " (exklusiv!)" : ""}` : `${muenzen} 🪙`;

  // erst die Box sperren (unique je Tag), dann den Gewinn gutschreiben
  const { error } = await supabase
    .from("spiel_funde")
    .insert({ user_id: user.id, art: "box", schluessel: `box:${heute}`, inhalt: { feld: f.id, artikel: artikelId ?? null, text }, muenzen });
  if (error) return { ok: false, fehler: "Heute schon gedreht." };
  if (a) await supabase.from("shop_kaeufe").insert({ user_id: user.id, artikel: a.id, preis: 0, ziel: "tagesbox" });
  if (idx < 0) idx = 0;
  revalidatePath("/duell");
  revalidatePath("/shop");
  return { ok: true, feld: idx, text };
}
