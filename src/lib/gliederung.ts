import type { SupabaseClient } from "@supabase/supabase-js";
import { anzeigeName, schoenerTitel } from "./lernen.ts";
import { natSort } from "./material.ts";

/** Gliederung eines Fachs (vom Lernlauf geschrieben, in courses.gliederung) */
export type Kapitel = { titel: string; kurz?: string; ueberblick?: string; themen: string[] };
export type Gliederung = { einleitung?: string; kapitel: Kapitel[] };

export type ThemaKurz = { id: string; titel: string; course_id: string; zusammenfassung?: string | null };
export type KapitelVoll = Kapitel & { nr: number; liste: ThemaKurz[] };
export type Fach = {
  name: string;
  /** Kurs, über den das Fach verlinkt wird (/lernen/fach/<id>) */
  id: string;
  kursIds: string[];
  einleitung?: string;
  kapitel: KapitelVoll[];
  /** Themen, die (noch) in keinem Kapitel stehen */
  rest: ThemaKurz[];
  hatGliederung: boolean;
};

const MAX_KAPITEL = 5;

/** Prüft und bereinigt eine Gliederung (vom Lernlauf oder aus der Datenbank). Unbekannte und doppelte Themen fallen raus. */
export function pruefeGliederung(x: unknown, erlaubt?: Set<string>): Gliederung | null {
  if (!x || typeof x !== "object") return null;
  const g = x as Record<string, unknown>;
  if (!Array.isArray(g.kapitel)) return null;
  const gesehen = new Set<string>();
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
  const kapitel = g.kapitel
    .filter((k) => k && typeof k === "object" && typeof (k as Record<string, unknown>).titel === "string")
    .map((k) => {
      const r = k as Record<string, unknown>;
      const themen = (Array.isArray(r.themen) ? r.themen : [])
        .map(String)
        .filter((id) => (!erlaubt || erlaubt.has(id)) && !gesehen.has(id) && (gesehen.add(id), true));
      return { titel: String(r.titel).trim(), kurz: text(r.kurz), ueberblick: text(r.ueberblick), themen };
    })
    .filter((k) => k.titel && k.themen.length)
    .slice(0, MAX_KAPITEL);
  if (!kapitel.length) return null;
  return { einleitung: text(g.einleitung), kapitel };
}

type KursZeile = { id: string; name: string; gliederung?: unknown };
type ThemaZeile = ThemaKurz & { art: string | null; status: string };

/**
 * Lädt die Fächer (Kurse mit gleichem Anzeigenamen gehören zusammen, z. B. Vorlesung + Übung) mit ihrer Gliederung.
 * Funktioniert auch, wenn die Spalte gliederung noch fehlt (dann ohne Kapitel).
 */
export async function ladeFaecher(supabase: SupabaseClient, opt: { mitText?: boolean } = {}): Promise<Fach[]> {
  const [kurseMit, themenRes] = await Promise.all([
    supabase.from("courses").select("id, name, gliederung"),
    supabase
      .from("lernthemen")
      .select(`id, titel, course_id, art, status${opt.mitText ? ", zusammenfassung" : ""}`)
      .eq("status", "fertig")
      .neq("art", "altklausur"),
  ]);
  let kurse = (kurseMit.data ?? []) as KursZeile[];
  if (kurseMit.error) kurse = ((await supabase.from("courses").select("id, name")).data ?? []) as KursZeile[];
  const themen = (themenRes.data ?? []) as unknown as ThemaZeile[];
  return faecherBauen(kurse, themen);
}

export function faecherBauen(kurse: KursZeile[], themen: ThemaKurz[]): Fach[] {
  const nachName = new Map<string, KursZeile[]>();
  for (const k of kurse) {
    const n = anzeigeName(k.name);
    if (!nachName.has(n)) nachName.set(n, []);
    nachName.get(n)!.push(k);
  }
  const faecher: Fach[] = [];
  for (const [name, ks] of nachName) {
    const ids = new Set(ks.map((k) => k.id));
    const liste = themen
      .filter((t) => ids.has(t.course_id))
      .map((t) => ({ ...t, titel: schoenerTitel(t.titel, t.zusammenfassung) }))
      .sort((a, b) => natSort(a.titel, b.titel));
    if (!liste.length) continue;
    const proKurs = (id: string) => liste.filter((t) => t.course_id === id).length;
    const haupt = [...ks].sort((a, b) => proKurs(b.id) - proKurs(a.id))[0];
    const roh = ks.map((k) => k.gliederung).find(Boolean) ?? null;
    const g = pruefeGliederung(roh, new Set(liste.map((t) => t.id)));
    const nachId = new Map(liste.map((t) => [t.id, t]));
    const kapitel: KapitelVoll[] = (g?.kapitel ?? []).map((k, i) => ({ ...k, nr: i + 1, liste: k.themen.map((id) => nachId.get(id)!).filter(Boolean) }));
    const drin = new Set(kapitel.flatMap((k) => k.themen));
    faecher.push({
      name,
      id: haupt.id,
      kursIds: [...ids],
      einleitung: g?.einleitung,
      kapitel,
      rest: liste.filter((t) => !drin.has(t.id)),
      hatGliederung: !!g,
    });
  }
  return faecher;
}

/** Fach zu einem Kurs (Seite /lernen/fach/<kursId>, auch für die Übungs-Kurse desselben Fachs) */
export const fachVon = (faecher: Fach[], kursId: string) => faecher.find((f) => f.kursIds.includes(kursId));

export type Station = { art: "start" } | { art: "kapitel"; nr: number } | { art: "thema"; id: string; nr: number | null };

/** Lesereihenfolge zum Durchklicken: Fach-Start → Kapitel 1 → seine Themen → Kapitel 2 → … → weitere Themen */
export function lesereihenfolge(f: Fach): Station[] {
  const s: Station[] = [{ art: "start" }];
  for (const k of f.kapitel) {
    s.push({ art: "kapitel", nr: k.nr });
    for (const t of k.liste) s.push({ art: "thema", id: t.id, nr: k.nr });
  }
  for (const t of f.rest) s.push({ art: "thema", id: t.id, nr: null });
  return s;
}

export function stationLink(f: Fach, s: Station) {
  if (s.art === "start") return `/lernen/fach/${f.id}`;
  if (s.art === "kapitel") return `/lernen/fach/${f.id}/${s.nr}`;
  return `/lernen/${s.id}`;
}

export function stationTitel(f: Fach, s: Station) {
  if (s.art === "start") return `${f.name}: Überblick`;
  if (s.art === "kapitel") return `Kapitel ${s.nr}: ${f.kapitel[s.nr - 1]?.titel ?? ""}`;
  return [...f.kapitel.flatMap((k) => k.liste), ...f.rest].find((t) => t.id === s.id)?.titel ?? "Thema";
}

/** Vorherige und nächste Station */
export function nachbarn(f: Fach, ist: (s: Station) => boolean) {
  const r = lesereihenfolge(f);
  const i = r.findIndex(ist);
  if (i < 0) return { zurueck: null, weiter: null };
  return { zurueck: r[i - 1] ?? null, weiter: r[i + 1] ?? null };
}
