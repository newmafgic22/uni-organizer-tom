// Erledigte Fächer: Ist die Klausur eines Fachs vorbei, wird es automatisch als „erledigt“ markiert (pro Person).
// Erledigte Fächer fallen aus Wiederholen, Lernplan und Lernaufwand heraus und stehen unter Lernen ausgegraut unten;
// Material, Klausur-Auswertung und Bericht bleiben erreichbar. Von Hand wieder aktivierbar (z. B. Nachklausur).
// Auslöser: Klausurtermine aus Portal2 (Prüfungsanmeldungen), von Hand eingetragene Termine (Material) und die
// Klausurtermine der Lernthemen. Steht noch ein späterer Termin an (Nachklausur), bleibt das Fach aktiv.
import { klausurFuer } from "./lernen.ts";
import type { Termin } from "./ical.ts";
import { schautMitglied, zweitBeginn, zweitEnde, zweitterminFuer } from "./zweittermine.ts";

/** Von Hand gesetzt, je Kurs-id (gespeichert in user_settings.notenrechner unter "_faecher") */
export type FachSchalter = Record<string, "aktiv" | "erledigt">;
export const SCHALTER_KEY = "_faecher";

export type KlausurDatum = { titel?: string; course_id?: string; beginn: string | null; ende?: string | null };
export type ErledigtInfo = { erledigt: boolean; grund: "klausur" | "manuell" | "immer" | null; datum: string | null };

/** Finanzmathematik ist schon vor dem Semester erledigt (Tom) */
const IMMER_ERLEDIGT = /finanzmathematik/i;
/** ohne Ende: Klausur gilt 4 Stunden nach Beginn als geschrieben */
const DAUER_MS = 4 * 3600_000;

/** Termine (Titel oder Kurs-id), die zu einem Kurs gehören */
function termineFuer(kurs: { id: string; name: string }, daten: KlausurDatum[]) {
  return daten.filter((d) => {
    if (!d.beginn) return false;
    if (d.course_id) return d.course_id === kurs.id;
    return !!d.titel && !!klausurFuer(kurs.name, [{ titel: d.titel.replace(/^Klausur:?\s+/i, "") } as Termin]);
  });
}

export function erledigtStatus(kurs: { id: string; name: string }, daten: KlausurDatum[], schalter: FachSchalter = {}, jetzt = Date.now()): ErledigtInfo {
  const ende = (d: KlausurDatum) => (d.ende ? Date.parse(d.ende) : Date.parse(d.beginn!) + DAUER_MS);
  const eigene = termineFuer(kurs, daten).filter((d) => Number.isFinite(ende(d)));
  const letzte = eigene.sort((a, b) => ende(b) - ende(a))[0];
  const datum = letzte?.beginn ?? null;
  const manuell = schalter[kurs.id];
  if (manuell) return { erledigt: manuell === "erledigt", grund: "manuell", datum };
  if (IMMER_ERLEDIGT.test(kurs.name)) return { erledigt: true, grund: "immer", datum };
  // ein späterer Termin (z. B. Nachklausur) hält das Fach aktiv
  if (!letzte || ende(letzte) > jetzt) return { erledigt: false, grund: null, datum };
  return { erledigt: true, grund: "klausur", datum };
}

/** Erledigt-Status aller Kurse; liest Termine und Schalter der Person (userId nur im Admin-Kontext nötig) */
export async function ladeErledigt(
  supabase: { from: (t: string) => any }, // eslint-disable-line @typescript-eslint/no-explicit-any
  userId?: string,
  datenId = userId,
): Promise<Map<string, ErledigtInfo>> {
  const sq = supabase.from("user_settings").select("notenrechner");
  let kq = supabase.from("courses").select("id, name, klausur_datum");
  let pq = supabase.from("pruefungstermine").select("titel, beginn, ende").eq("angemeldet", true);
  let lq = supabase.from("lernthemen").select("course_id, klausur_am").not("klausur_am", "is", null).limit(2000);
  if (datenId) {
    kq = kq.eq("user_id", datenId);
    pq = pq.eq("user_id", datenId);
    lq = lq.eq("user_id", datenId);
  }
  const [{ data: einst }, { data: kurse }, { data: pruef }, { data: lt }, mitglied] = await Promise.all([
    userId ? sq.eq("user_id", userId).maybeSingle() : sq.maybeSingle(),
    kq,
    pq,
    lq,
    schautMitglied(supabase, userId, datenId),
  ]);
  const schalter = (((einst?.notenrechner ?? {}) as Record<string, unknown>)[SCHALTER_KEY] ?? {}) as FachSchalter;
  const daten: KlausurDatum[] = [
    ...((pruef ?? []) as { titel: string; beginn: string | null; ende: string | null }[]),
    ...((kurse ?? []) as { id: string; klausur_datum: string | null }[]).filter((k) => k.klausur_datum).map((k) => ({ course_id: k.id, beginn: k.klausur_datum })),
    ...((lt ?? []) as { course_id: string; klausur_am: string }[]).map((t) => ({ course_id: t.course_id, beginn: t.klausur_am })),
    ...((kurse ?? []) as { id: string; name: string }[]).flatMap((k) => {
      const z = zweitterminFuer(k.name, mitglied);
      return z ? [{ course_id: k.id, beginn: zweitBeginn(z).toISOString(), ende: zweitEnde(z).toISOString() }] : [];
    }),
  ];
  const out = new Map<string, ErledigtInfo>();
  for (const k of (kurse ?? []) as { id: string; name: string }[]) out.set(k.id, erledigtStatus(k, daten, schalter));
  return out;
}

export const erledigteIds = (m: Map<string, ErledigtInfo>) => new Set([...m].filter(([, i]) => i.erledigt).map(([id]) => id));
