// Lädt das Material eines Fachs und berechnet die Kalibrierung gegen eingetragene echte Klausuren.
// Die fachübergreifenden Faustregeln werden für 6 Stunden zwischengespeichert (sie ändern sich nur, wenn eine
// echte Klausur dazukommt oder neues Material aufbereitet wird), damit Üben und Startseite nicht langsamer werden.
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { ECHTE_KLAUSUREN, type EchteKlausur } from "@/lib/echteKlausuren";
import { festesFach } from "@/lib/festeKlausuren";
import { START_FAUSTREGELN, altHaeufigkeit, faustregeln, kalibrieren, materialAus, themenGewicht, type Faustregeln, type Kalibrierung } from "@/lib/kalibrierung";

type Db = { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any

export type KursZeile = { id: string; name: string };
export type ThemaZeile = { id: string; titel: string; art: string | null; course_id: string; katalog: unknown[] | null; karten: unknown[] | null };

/** Kurse und fertige Lernthemen eines Fachs (datenId: wessen Material; bei Mitgliedern der Besitzer) */
export async function ladeFachMaterial(db: Db, klausur: EchteKlausur, datenId?: string) {
  let kq = db.from("courses").select("id, name");
  if (datenId) kq = kq.eq("user_id", datenId);
  const { data: kurse } = await kq;
  const passend = ((kurse ?? []) as KursZeile[]).filter((k) => klausur.kursPasst.test(k.name));
  if (!passend.length) return { kurse: passend, themen: [] as ThemaZeile[] };
  let tq = db
    .from("lernthemen")
    .select("id, titel, art, course_id, katalog, karten")
    .in("course_id", passend.map((k) => k.id))
    .eq("status", "fertig")
    .limit(600);
  if (datenId) tq = tq.eq("user_id", datenId);
  const { data: themen } = await tq;
  return { kurse: passend, themen: (themen ?? []) as ThemaZeile[] };
}

export function kalibrierungAus(klausur: EchteKlausur, kurse: KursZeile[], themen: ThemaZeile[]): Kalibrierung {
  const fest = kurse.map((k) => festesFach(k.name)).find(Boolean);
  // die echte Klausur selbst steht auch unter den festen Klausuren: nicht gegen sich selbst vergleichen
  const probe = (fest?.klausuren ?? []).filter((k) => !klausur.festNr || k.nr < klausur.festNr);
  const vorher = themen.filter((t) => !(t.art === "altklausur" && klausur.imMaterial?.test(t.titel.trim())));
  return kalibrieren(klausur.fach, klausur.titel, klausur.aufgaben, materialAus(vorher, probe));
}

export type KalibrierungsStand = {
  /** fachübergreifend, Startwert für Fächer ohne eigene echte Klausur */
  regeln: Faustregeln;
  /** je eingetragener Klausur die eigenen Werte des Fachs */
  jeKlausur: { id: string; regeln: Faustregeln }[];
};

/** Faustregeln aus allen eingetragenen echten Klausuren (zwischengespeichert, je Datenbesitzer) */
export const ladeKalibrierungsStand = (datenId: string): Promise<KalibrierungsStand> =>
  unstable_cache(
    async () => {
      try {
        const db = createAdminClient();
        const jeKlausur: KalibrierungsStand["jeKlausur"] = [];
        const liste: Kalibrierung[] = [];
        for (const k of ECHTE_KLAUSUREN) {
          const { kurse, themen } = await ladeFachMaterial(db, k, datenId);
          if (!themen.length) continue;
          const kal = kalibrierungAus(k, kurse, themen);
          liste.push(kal);
          jeKlausur.push({ id: k.id, regeln: faustregeln([kal]) });
        }
        return { regeln: faustregeln(liste), jeKlausur };
      } catch (e) {
        console.error("Faustregeln nicht berechnet:", e);
        return { regeln: START_FAUSTREGELN, jeKlausur: [] };
      }
    },
    ["kalibrierung-v2", datenId, ECHTE_KLAUSUREN.map((k) => k.id).join(",")],
    { revalidate: 6 * 3600 },
  )();

/** Regeln für einen Kurs: eigene Kalibrierung, sobald es eine echte Klausur des Fachs gibt, sonst die Faustregeln */
export function regelnFuerKurs(stand: KalibrierungsStand, kursName: string): Faustregeln {
  const eigene = stand.jeKlausur.filter((x) => ECHTE_KLAUSUREN.find((k) => k.id === x.id)?.kursPasst.test(kursName));
  return eigene.length ? eigene[eigene.length - 1].regeln : stand.regeln;
}

/** Gewicht je Lernthema für das Üben (klausurnahe Themen öfter), je Kurs nach dessen Regeln */
export function themenGewichte(
  themen: { id: string; art?: string | null; course_id: string; katalog?: unknown[] | null }[],
  kursNamen: Map<string, string>,
  stand: KalibrierungsStand,
) {
  const out = new Map<string, number>();
  const jeKurs = new Map<string, typeof themen>();
  for (const t of themen) jeKurs.set(t.course_id, [...(jeKurs.get(t.course_id) ?? []), t]);
  for (const [kid, liste] of jeKurs) {
    const regeln = regelnFuerKurs(stand, kursNamen.get(kid) ?? "");
    const h = altHaeufigkeit(liste);
    const vorlesungen = liste.filter((t) => t.art !== "altklausur");
    // Häufigkeit nur über Vorlesungen mitteln, die es gibt (sonst zählen verwaiste Verweise mit)
    const hv = new Map(vorlesungen.map((t) => [t.id, h.get(t.id) ?? 0]));
    for (const t of liste) out.set(t.id, themenGewicht(t, [...hv.values()].some((x) => x > 0) ? hv : new Map(), regeln));
  }
  return out;
}

/** Gewichte für die Themen eines Fachs (Probeklausur, Simulation); ohne Kalibrierung alle 1 */
export async function fachGewichte(
  datenId: string | null | undefined,
  kursName: string,
  themen: { id: string; art?: string | null; katalog?: unknown[] | null }[],
) {
  if (!datenId) return new Map<string, number>();
  const stand = await ladeKalibrierungsStand(datenId).catch(() => null);
  if (!stand) return new Map<string, number>();
  return themenGewichte(
    themen.map((t) => ({ ...t, course_id: "fach" })),
    new Map([["fach", kursName]]),
    stand,
  );
}
