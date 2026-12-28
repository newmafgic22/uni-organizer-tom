// Wiederholen nach dem Leitner-Prinzip, berechnet aus den gespeicherten Antworten (keine eigene Tabelle nötig).
// Nicht gewusst → heute nochmal, teilweise → morgen, gewusst → 1, 3, 7, 14 Tage (je öfter in Folge gewusst).
// Vor der Klausur wird der Abstand gedeckelt, damit jede Frage bis zur Klausur mindestens noch einmal drankommt.

import { klausurDatumMitZweit, schautMitglied } from "./zweittermine.ts";
import { erledigteIds, ladeErledigt } from "./erledigt.ts";

export type Antwort = { thema_id: string; nr: number; bewertung: string; created_at: string };
export type ThemaInfo = { id: string; fertig_at: string | null; klausur_am: string | null; anzahl: number };

const TAG = 86_400_000;
export const ABSTAENDE = [1, 3, 7, 14, 30];

export type Status = {
  thema_id: string;
  nr: number;
  faellig: boolean;
  neu: boolean;
  faellig_am: number;
  serie: number;
  klausur: number;
  /** Bewertung der letzten Antwort (null = noch nie geübt) */
  letzte: "richtig" | "teilweise" | "falsch" | null;
};

export function fragenStatus(themen: ThemaInfo[], antworten: Antwort[], jetzt = Date.now()): Status[] {
  const nachFrage = new Map<string, Antwort[]>();
  for (const a of antworten) {
    const key = `${a.thema_id}#${a.nr}`;
    if (!nachFrage.has(key)) nachFrage.set(key, []);
    nachFrage.get(key)!.push(a);
  }
  const heuteEnde = new Date(jetzt);
  heuteEnde.setHours(23, 59, 59, 999);
  const out: Status[] = [];
  for (const t of themen) {
    const ab = t.fertig_at ? Date.parse(t.fertig_at) : 0;
    const klausur = t.klausur_am ? Date.parse(t.klausur_am) : Infinity;
    for (let nr = 0; nr < t.anzahl; nr++) {
      // Antworten von vor einer Neuerstellung des Themas gehören zu anderen Fragen
      const liste = (nachFrage.get(`${t.id}#${nr}`) ?? [])
        .filter((a) => Date.parse(a.created_at) >= ab)
        .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
      if (!liste.length) {
        out.push({ thema_id: t.id, nr, faellig: false, neu: true, faellig_am: Infinity, serie: 0, klausur, letzte: null });
        continue;
      }
      const letzte = liste[liste.length - 1];
      const zeit = Date.parse(letzte.created_at);
      let serie = 0;
      for (let i = liste.length - 1; i >= 0 && liste[i].bewertung === "richtig"; i--) serie++;
      let tage = letzte.bewertung === "falsch" ? 0 : letzte.bewertung === "teilweise" ? 1 : ABSTAENDE[Math.min(serie - 1, ABSTAENDE.length - 1)];
      // vor der Klausur: höchstens die Hälfte der Restzeit warten
      if (Number.isFinite(klausur) && klausur > zeit) tage = Math.min(tage, Math.max(1, Math.floor((klausur - zeit) / TAG / 2)));
      const faellig_am = tage === 0 ? zeit : startTag(zeit) + tage * TAG;
      const b = letzte.bewertung === "richtig" || letzte.bewertung === "teilweise" ? letzte.bewertung : "falsch";
      out.push({ thema_id: t.id, nr, faellig: faellig_am <= heuteEnde.getTime(), neu: false, faellig_am, serie, klausur, letzte: b });
    }
  }
  return out;
}

function startTag(ms: number) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Reihenfolge für eine Sitzung: zuerst nächste Klausur, dann am längsten überfällig.
 *  gewicht (je Thema, aus der Kalibrierung): neue Fragen aus klausurnahen Themen kommen bei gleicher Klausur zuerst. */
export function sitzung(status: Status[], mitNeuen: boolean, max = 40, gewicht?: Map<string, number>) {
  const g = (s: Status) => gewicht?.get(s.thema_id) ?? 1;
  const faellig = status.filter((s) => s.faellig).sort((a, b) => a.klausur - b.klausur || a.faellig_am - b.faellig_am);
  const neu = mitNeuen ? status.filter((s) => s.neu).sort((a, b) => a.klausur - b.klausur || g(b) - g(a)) : [];
  return [...faellig, ...neu].slice(0, max);
}

type Db = { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Lädt fertige Themen + Antworten und berechnet den Wiederhol-Status aller Katalogfragen. */
/** userId (nur Admin-Kontext): wessen Antworten; datenId: wessen Lernthemen (bei Mitgliedern der Besitzer).
 *  ohneErledigte: Fächer, deren Klausur vorbei ist (src/lib/erledigt.ts), fallen raus (nicht bei einem bestimmten Kurs). */
export async function ladeWiederholen(supabase: Db, kursId?: string | string[], userId?: string, mitKatalog = false, datenId = userId, ohneErledigte = !kursId) {
  // Ohne Katalog reicht die Anzahl der Fragen (spart viele Daten auf Start- und Lernseite)
  let q = supabase
    .from("lernthemen")
    .select(`id, titel, art, fertig_at, klausur_am, katalog_anzahl, course_id, courses(name)${mitKatalog ? ", katalog" : ""}`)
    .eq("status", "fertig")
    .order("titel");
  if (Array.isArray(kursId)) q = q.in("course_id", kursId);
  else if (kursId) q = q.eq("course_id", kursId);
  if (datenId) q = q.eq("user_id", datenId);
  // Themen und Antworten parallel laden
  const [{ data: themen }, antworten, erledigt, mitglied] = await Promise.all([
    q,
    ladeAntworten(supabase, userId),
    ohneErledigte ? ladeErledigt(supabase, userId, datenId).then(erledigteIds).catch(() => new Set<string>()) : new Set<string>(),
    schautMitglied(supabase, userId, datenId),
  ]);
  const liste = ((themen ?? []) as { course_id: string }[]).filter((t) => !erledigt.has(t.course_id)) as {
    id: string;
    titel: string;
    art?: string | null;
    fertig_at: string | null;
    klausur_am: string | null;
    katalog?: unknown[] | null;
    katalog_anzahl: number | null;
    course_id: string;
    courses?: { name: string } | null;
  }[];
  // Ist der erste Termin vorbei, zählen Reihenfolge und Abstände bis zum Zweittermin
  for (const t of liste) t.klausur_am = klausurDatumMitZweit(t.courses?.name ?? "", t.klausur_am, mitglied);
  const infos = liste.map((t) => ({ id: t.id, fertig_at: t.fertig_at, klausur_am: t.klausur_am, anzahl: t.katalog_anzahl ?? 0 }));
  const status = fragenStatus(infos, antworten);
  return { themen: liste, status, antworten, infos };
}

/** Supabase liefert höchstens 1000 Zeilen pro Abfrage → seitenweise laden.
 *  Die erste Seite liefert die Gesamtzahl mit, alle weiteren Seiten kommen dann gleichzeitig (statt nacheinander). */
async function ladeAntworten(supabase: Db, userId?: string) {
  const seite = (von: number, zaehlen = false) =>
    supabase
      .from("antworten")
      .select("thema_id, nr, bewertung, created_at", zaehlen ? { count: "exact" } : undefined)
      .eq("art", "katalog")
      .eq(userId ? "user_id" : "art", userId ?? "katalog")
      .order("created_at")
      .order("id")
      .range(von, von + 999) as Promise<{ data: Antwort[] | null; count?: number | null }>;
  const erste = await seite(0, true);
  const antworten = [...(erste.data ?? [])];
  if (antworten.length < 1000) return antworten;
  const gesamt = Math.min(erste.count ?? 50_000, 50_000);
  const starts: number[] = [];
  for (let von = 1000; von < gesamt; von += 1000) starts.push(von);
  const rest = await Promise.all(starts.map((von) => seite(von)));
  for (const r of rest) antworten.push(...(r.data ?? []));
  return antworten;
}
