"use server";
import { requireUser } from "@/lib/supabase/server";
import { kurzTitel, type KatalogFrage } from "@/lib/lernen";
import { kartenHtml } from "@/lib/karten";
import { ausSchluessel, schluessel } from "@/lib/kursUeben";
import type { Karte } from "@/components/Abfrage";

/** Karte einer Katalogfrage (wie auf der Wiederholen-Seite) */
const karteAus = (t: { id: string; titel: string; course_id: string }, f: KatalogFrage, nr: number): Karte => ({
  ...f,
  themaId: t.id,
  nr,
  thema: kurzTitel(t.titel),
  kursId: t.course_id,
  stelleThemaId: f.stelle_thema,
});

/**
 * „Kurs üben“ lädt die Fragen paketweise nach (Schlüssel "<themaId>#<nr>", höchstens 60 je Aufruf).
 * Antwort: Schlüssel → fertig aufbereitete Karte (null = gibt es nicht mehr).
 */
export async function kursKarten(schluesselListe: string[]): Promise<Record<string, Karte | null>> {
  const { supabase } = await requireUser();
  const teile = schluesselListe.slice(0, 60).map(ausSchluessel).filter(Boolean) as [string, number][];
  const ids = [...new Set(teile.map(([id]) => id))];
  if (!ids.length) return {};
  const { data } = await supabase.from("lernthemen").select("id, titel, course_id, katalog").in("id", ids);
  const nachId = new Map(((data ?? []) as { id: string; titel: string; course_id: string; katalog: KatalogFrage[] | null }[]).map((t) => [t.id, t]));
  const karten: Karte[] = [];
  const keys: string[] = [];
  const out: Record<string, Karte | null> = {};
  for (const [id, nr] of teile) {
    const t = nachId.get(id);
    const f = t?.katalog?.[nr];
    if (!t || !f) {
      out[schluessel(id, nr)] = null;
      continue;
    }
    karten.push(karteAus(t, f, nr));
    keys.push(schluessel(id, nr));
  }
  kartenHtml(karten).forEach((k, i) => (out[keys[i]] = k));
  return out;
}
