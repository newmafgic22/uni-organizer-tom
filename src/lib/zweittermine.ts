// Zweittermine im Februar 2027, von Hand eingetragen (Portal2 zeigt sie erst nach der Anmeldung).
// Sobald für ein Fach eine Anmeldung aus Portal2 oder ein Kalendereintrag da ist, gewinnt immer der.
// QM: 08.02.2027 (QM Orga Slides 2026). Analysis: Tag steht nur in Portal2, die Zweittermine der Uni laufen
// vom 06.02. bis 13.02.2027 (uni-mannheim.de, Prüfungszeiträume), geplant wird deshalb ab dem 06.02.
// Analysis gilt nur für Mitglieder (Fynn): Für den Besitzer bleibt das Fach nach dem ersten Termin erledigt.
import type { Termin } from "./ical.ts";
import { nutzerAusToken } from "./supabase/token.ts";
import { istMitglied } from "./allowed.ts";
import { fmtTagKurz, plusTage, tagStart } from "./zeit.ts";

export type Zweittermin = {
  /** erkennt Kurs und Prüfung am Namen */
  passt: RegExp;
  name: string;
  /** Tag (YYYY-MM-DD); steht er noch nicht fest, der frühestmögliche */
  tag: string;
  /** nur wenn der Tag noch offen ist: letzter möglicher Tag */
  bis?: string;
  nurMitglieder?: boolean;
};

export const ZWEITTERMINE: Zweittermin[] = [
  { passt: /quantitative methoden/i, name: "Quantitative Methoden", tag: "2027-02-08" },
  { passt: /^(?:klausur:?\s+)?(?:CC 301\s+)?analysis/i, name: "Analysis", tag: "2027-02-06", bis: "2027-02-13", nurMitglieder: true },
];

/** Portal2-Termine ab hier sind schon der zweite Termin */
const AB = Date.parse("2027-01-10T00:00:00Z");

export const zweitBeginn = (z: Zweittermin) => tagStart(z.tag);
/** erst wenn auch der letzte mögliche Tag vorbei ist, gilt die Klausur als geschrieben */
export const zweitEnde = (z: Zweittermin) => tagStart(plusTage(z.bis ?? z.tag, 1));
const kurzTag = (key: string) => fmtTagKurz(key).replace(/^\S+\s/, "");
export const zweitHinweis = (z: Zweittermin) => (z.bis ? `2. Termin, genauer Tag noch offen (${kurzTag(z.tag)} bis ${kurzTag(z.bis)})` : "2. Termin, Uhrzeit noch offen");

/** Kommender Zweittermin eines Fachs für diese Person */
export function zweitterminFuer(name: string, mitglied: boolean, jetzt = Date.now()): Zweittermin | undefined {
  return ZWEITTERMINE.find((z) => (mitglied || !z.nurMitglieder) && z.passt.test(name) && zweitEnde(z).getTime() > jetzt);
}

/** Zweittermine als Kalender-Termine; bekannt = Klausuren, die schon aus Portal2 oder von Hand da sind */
export function zweittermine(mitglied: boolean, bekannt: { titel: string; start: Date }[] = []): Termin[] {
  return ZWEITTERMINE.filter((z) => (mitglied || !z.nurMitglieder) && !bekannt.some((b) => z.passt.test(b.titel) && b.start.getTime() >= AB)).map((z) => ({
    id: `zweittermin-${z.name}`,
    titel: `Klausur ${z.name} (2. Termin${z.bis ? ", Tag noch offen" : ""})`,
    start: zweitBeginn(z),
    ende: tagStart(plusTage(z.tag, 1)),
    ganztags: true,
    beschreibung: zweitHinweis(z),
    kategorie: "Prüfung",
    quelle: "sonstig",
    hinweis: zweitHinweis(z),
    ...(z.bis ? { tagOffen: true } : {}),
  }));
}

/** Klausurdatum eines Lernthemas: Ist der erste Termin vorbei, zählt der Zweittermin (wenn es einen gibt) */
export function klausurDatumMitZweit(kursName: string, klausurAm: string | null, mitglied: boolean, jetzt = Date.now()): string | null {
  if (klausurAm && Date.parse(klausurAm) > jetzt) return klausurAm;
  const z = zweitterminFuer(kursName, mitglied, jetzt);
  return z ? zweitBeginn(z).toISOString() : klausurAm;
}

/**
 * Prüfung eines Fachs aus den Portal2-Anmeldungen: die nächste kommende, sonst der Zweittermin, sonst die letzte vergangene.
 * hinweis steht nur beim Zweittermin (von Hand eingetragen, ohne Uhrzeit).
 */
export function naechstePruefung<P extends { titel: string; beginn: string | null }>(
  fachName: string,
  muster: RegExp,
  pruefungen: P[],
  mitglied: boolean,
  jetzt = Date.now(),
): (P & { hinweis?: string }) | { titel: string; beginn: string; hinweis: string } | null {
  const eigene = pruefungen.filter((p) => muster.test(p.titel));
  const zeit = (p: P) => Date.parse(p.beginn!);
  const mitDatum = eigene.filter((p) => p.beginn).sort((a, b) => zeit(a) - zeit(b));
  const kommend = mitDatum.find((p) => zeit(p) > jetzt);
  if (kommend) return kommend;
  const z = zweitterminFuer(fachName, mitglied, jetzt);
  // am Tag nach einer Portal2-Prüfung im Februar nicht wieder auf den Zweittermin zurückfallen
  if (z && !mitDatum.some((p) => zeit(p) >= AB)) return { titel: z.name, beginn: zweitBeginn(z).toISOString(), hinweis: zweitHinweis(z) };
  return mitDatum.at(-1) ?? eigene[0] ?? null;
}

/** Schaut ein Mitglied zu? Im Admin-Kontext über die ids, sonst über den Login. */
export async function schautMitglied(supabase: unknown, userId?: string, datenId = userId): Promise<boolean> {
  if (userId) return userId !== datenId;
  const s = supabase as Parameters<typeof nutzerAusToken>[0];
  if (!s?.auth?.getClaims) return false;
  return istMitglied(await nutzerAusToken(s).catch(() => null));
}
