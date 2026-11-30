import type { SupabaseClient } from "@supabase/supabase-js";
import { istHauptdatei, istLernmodul, istSchoenerTitel, schoenerTitel } from "@/lib/lernen";

type M = { id: string; course_id: string; dateiname: string; hat_text: boolean | null };

export const themaTitel = (dateiname: string) =>
  dateiname.replace(/\.[a-z0-9]+$/i, "").replace(/ \(Lernmodul\)$/, "").replace(/_/g, " ");

/** "GvwlHws2026Kapitel23VGRKomplett.pptx" → "gvwlhws2026kapitel23vgrkomplett" (PDF und PPTX derselben Folien gleich) */
export const dateiStamm = (dateiname: string) => dateiname.replace(/\.[a-z0-9]+$/i, "").toLowerCase().replace(/[^a-z0-9äöüß]+/g, "");

/** Soll aus dieser Datei automatisch ein Lernthema werden? (Vorlesungsfolien oder Lernmodul mit Text) */
export const lohntThema = (m: { dateiname: string; hat_text: boolean | null }) =>
  !!m.hat_text && (istHauptdatei(m.dateiname) || istLernmodul(m.dateiname));

/** Legt Lernthemen für die Materialien an (vorhandene bleiben unverändert). Gibt die Anzahl zurück. */
export async function themenAnlegen(db: SupabaseClient, userId: string, materialien: M[], klausurAm: string | null) {
  // Dieselbe Vorlesung liegt oft als PDF und als PowerPoint vor: nur einmal einreihen (PDF bevorzugt)
  const kurse = [...new Set(materialien.map((m) => m.course_id))];
  const { data: vorhanden } = kurse.length
    ? await db.from("lernthemen").select("material_id, materials(dateiname)").in("course_id", kurse)
    : { data: [] };
  const belegt = new Set(
    (vorhanden ?? []).map((v) => `${dateiStamm((v.materials as unknown as { dateiname: string } | null)?.dateiname ?? "")}`),
  );
  const vorhandeneIds = new Set((vorhanden ?? []).map((v) => v.material_id));
  const sortiert = [...materialien].sort((a, b) => Number(!/\.pdf$/i.test(a.dateiname)) - Number(!/\.pdf$/i.test(b.dateiname)));
  const auswahl: M[] = [];
  for (const m of sortiert) {
    const stamm = dateiStamm(m.dateiname);
    if (!vorhandeneIds.has(m.id) && belegt.has(stamm)) continue;
    belegt.add(stamm);
    auswahl.push(m);
  }
  const zeilen = auswahl.map((m) => ({
    user_id: userId,
    material_id: m.id,
    course_id: m.course_id,
    titel: themaTitel(m.dateiname),
    klausur_am: klausurAm,
  }));
  if (!zeilen.length) return 0;
  const { error } = await db.from("lernthemen").upsert(zeilen, { onConflict: "user_id,material_id", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
  return zeilen.length;
}

/** Alte Thementitel aus Dateinamen ("GvwlHws2026Kapitel23VGRKomplett") einmalig durch verständliche ersetzen. */
export async function titelAufraeumen(db: SupabaseClient, themen: { id: string; titel: string; status: string }[]) {
  const alt = themen.filter((t) => t.status === "fertig" && !istSchoenerTitel(t.titel));
  if (!alt.length) return new Map<string, string>();
  const { data } = await db.from("lernthemen").select("id, titel, zusammenfassung").in("id", alt.map((t) => t.id));
  const neu = new Map<string, string>();
  await Promise.all(
    (data ?? []).map(async (t) => {
      const titel = schoenerTitel(t.titel, t.zusammenfassung);
      if (titel === t.titel) return;
      const { error } = await db.from("lernthemen").update({ titel }).eq("id", t.id);
      if (!error) neu.set(t.id, titel);
    }),
  );
  return neu;
}
