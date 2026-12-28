// Lädt alle Karteikarten (Fachbegriffe, KI-Karten, eigene Karten) und den Lernkartei-Stand der Person.
import type { SupabaseClient } from "@supabase/supabase-js";
import { ladeFaecher, type Fach } from "@/lib/gliederung";
import { ladeMitglieder } from "@/lib/gruppeDaten";
import { kurz } from "@/lib/farben";
import { kurzTitel } from "@/lib/lernen";
import { kartenStatus, schluesselBegriff, schluesselEigen, schluesselKi, type KarteiKarte, type KartenAntwort, type KartenStatus } from "@/lib/karteikarten";
import { klausurDatumMitZweit, schautMitglied } from "@/lib/zweittermine";
import type { FachTag } from "@/lib/glossar";

export type EigeneKarte = { id: string; user_id: string; course_id: string | null; vorne: string; hinten: string; created_at: string };

export type KarteiDaten = {
  faecher: Fach[];
  karten: KarteiKarte[];
  status: KartenStatus[];
  eigene: EigeneKarte[];
  /** Hat der Lernlauf schon KI-Karten erstellt bzw. wartet noch etwas? */
  kiOffen: number;
};

export async function ladeKartei(supabase: SupabaseClient, userId: string): Promise<KarteiDaten> {
  const [faecher, themenRes, glossarRes, eigeneRes, mitglieder, antworten, mitglied] = await Promise.all([
    ladeFaecher(supabase),
    supabase.from("lernthemen").select("id, titel, course_id, klausur_am, karten, karten_at").eq("status", "fertig").neq("art", "altklausur").limit(2000),
    supabase.from("glossar").select("slug, begriff, kurz, faecher, themen").limit(5000),
    supabase.from("eigene_karten").select("id, user_id, course_id, vorne, hinten, created_at").order("created_at", { ascending: false }).limit(5000),
    ladeMitglieder(supabase, userId),
    ladeKartenAntworten(supabase, userId),
    schautMitglied(supabase),
  ]);
  const themen = (themenRes.data ?? []) as { id: string; titel: string; course_id: string; klausur_am: string | null; karten: { vorne: string; hinten: string }[] | null; karten_at: string | null }[];
  const fachVonKurs = new Map<string, Fach>();
  for (const f of faecher) for (const k of f.kursIds) fachVonKurs.set(k, f);
  const fachNachName = new Map(faecher.map((f) => [kurz(f.name), f]));
  // Klausurtermin je Fach: frühester Termin seiner Themen
  const klausurFach = new Map<string, number>();
  for (const t of themen) {
    const f = fachVonKurs.get(t.course_id);
    const am = f && klausurDatumMitZweit(f.name, t.klausur_am, mitglied);
    if (!f || !am) continue;
    const ms = Date.parse(am);
    klausurFach.set(f.id, Math.min(klausurFach.get(f.id) ?? Infinity, ms));
  }
  const klausur = (fachIds: string[]) => Math.min(Infinity, ...fachIds.map((id) => klausurFach.get(id) ?? Infinity));
  const themaKurs = new Map(themen.map((t) => [t.id, t.course_id]));

  const karten: KarteiKarte[] = [];
  // 1) Fachbegriffe: vorne Begriff, hinten Kurzdefinition
  for (const g of (glossarRes.data ?? []) as { slug: string; begriff: string; kurz: string; faecher: FachTag[]; themen: string[] }[]) {
    const ids = [...new Set((g.faecher ?? []).map((t) => fachNachName.get(t.fach)?.id).filter((x): x is string => !!x))];
    const kursId = (g.themen ?? []).map((t) => themaKurs.get(t)).find(Boolean) ?? (ids[0] ? faecher.find((f) => f.id === ids[0])!.id : null);
    karten.push({
      schluessel: schluesselBegriff(g.slug),
      quelle: "begriff",
      courseId: kursId ?? null,
      faecher: ids,
      vorne: g.begriff,
      hinten: g.kurz,
      info: (g.faecher ?? []).map((t) => t.fach).join(" · "),
      link: `/lernen/glossar/${g.slug}`,
      klausur: klausur(ids),
    });
  }
  // 2) KI-Karten je Thema
  let kiOffen = 0;
  for (const t of themen) {
    const f = fachVonKurs.get(t.course_id);
    if (!t.karten_at) kiOffen++;
    (t.karten ?? []).forEach((k, nr) =>
      karten.push({
        schluessel: schluesselKi(t.id, nr),
        quelle: "ki",
        courseId: t.course_id,
        faecher: f ? [f.id] : [],
        vorne: k.vorne,
        hinten: k.hinten,
        info: kurzTitel(t.titel),
        link: `/lernen/${t.id}?tab=zusammenfassung`,
        klausur: f ? klausur([f.id]) : Infinity,
      }),
    );
  }
  // 3) Eigene Karten (die ganze Gruppe sieht sie)
  const eigene = (eigeneRes.data ?? []) as EigeneKarte[];
  const name = new Map(mitglieder.map((m) => [m.id, m.name]));
  for (const e of eigene) {
    const f = e.course_id ? fachVonKurs.get(e.course_id) : undefined;
    karten.push({
      schluessel: schluesselEigen(e.id),
      quelle: "eigen",
      courseId: e.course_id,
      faecher: f ? [f.id] : [],
      vorne: e.vorne,
      hinten: e.hinten,
      info: e.user_id === userId ? "deine Karte" : `von ${name.get(e.user_id) ?? "der Gruppe"}`,
      klausur: f ? klausur([f.id]) : Infinity,
    });
  }
  return { faecher, karten, status: kartenStatus(karten, antworten), eigene, kiOffen };
}

/** Supabase liefert höchstens 1000 Zeilen pro Abfrage → seitenweise laden */
async function ladeKartenAntworten(supabase: SupabaseClient, userId: string) {
  const out: KartenAntwort[] = [];
  for (let von = 0; von < 50_000; von += 1000) {
    const { data, error } = await supabase
      .from("karten_antworten")
      .select("schluessel, bewertung, created_at")
      .eq("user_id", userId)
      .order("created_at")
      .range(von, von + 999);
    if (error || !data) break;
    out.push(...(data as KartenAntwort[]));
    if (data.length < 1000) break;
  }
  return out;
}
