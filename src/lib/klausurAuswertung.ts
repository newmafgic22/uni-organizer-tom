// Echte Klausuren, zu denen man die eigenen Antworten eintragen kann („Meine Klausur auswerten“),
// und der Vergleich in der Gruppe (/lernen/klausur-vergleich). Reine Logik, ohne Datenbank.
import { bewerteAufgabe, eintragSaeubern, GVWL_KLAUSUR_2026, istEingetragen, KLAUSUR_2026_ID, KLAUSUR_2026_NR, KLAUSUR_2026_TITEL, TEIL_NAME, teilVon, type EchteAufgabe, type EigeneAntwort, type Eintrag, type Selbst } from "./gvwlKlausur2026.ts";
import { ANA_2026_ID, ANA_2026_NR, ANA_2026_TITEL, ANA_KLAUSUR_2026 } from "./ana/klausur2026.ts";
import { detailPunkte, type SimZeile } from "./simVerlauf.ts";

export type AuswertKlausur = {
  id: string;
  /** Kurzname, z. B. "Analysis" */
  fach: string;
  /** voller Fachname (für die Kursfarbe) */
  fachName: string;
  titel: string;
  kursPasst: RegExp;
  aufgaben: EchteAufgabe[];
  /** sicher bestanden ab so vielen Punkten */
  bestehenPunkte: number;
  /** Themen-Kennung in Simulationen, z. B. "ana:6" */
  simThema: string;
  /** Nummer unter den festen Klausuren */
  festNr: number;
  teile: { id: string; name: string }[];
  teil: (a: EchteAufgabe) => string;
  /** Aufgaben in der Reihenfolge des Originals: Nummern und Buchstaben anzeigen */
  original?: string;
};

const anaTeil = (a: EchteAufgabe) => a.t.split(" · ")[0];
const ANA_AUFGABEN: EchteAufgabe[] = ANA_KLAUSUR_2026.map((a, i) => ({ ...a, id: String(i + 1) }));

export const AUSWERT_KLAUSUREN: AuswertKlausur[] = [
  {
    id: KLAUSUR_2026_ID,
    fach: "GVWL",
    fachName: "Grundlagen der Volkswirtschaftslehre",
    titel: KLAUSUR_2026_TITEL,
    kursPasst: /volkswirtschaft/i,
    aufgaben: GVWL_KLAUSUR_2026,
    bestehenPunkte: 15,
    simThema: `gvwl:${KLAUSUR_2026_NR}`,
    festNr: KLAUSUR_2026_NR,
    teile: Object.entries(TEIL_NAME).map(([id, name]) => ({ id, name })),
    teil: (a) => teilVon(a.id),
  },
  {
    id: ANA_2026_ID,
    fach: "Analysis",
    fachName: "Analysis",
    titel: ANA_2026_TITEL,
    kursPasst: /analysis/i,
    aufgaben: ANA_AUFGABEN,
    bestehenPunkte: 13,
    simThema: `ana:${ANA_2026_NR}`,
    festNr: ANA_2026_NR,
    teile: [...new Set(ANA_AUFGABEN.map(anaTeil))].map((t) => ({ id: t, name: t })),
    teil: anaTeil,
    original: "Version B",
  },
];

export const auswertKlausur = (id: string | undefined) => AUSWERT_KLAUSUREN.find((k) => k.id === id) ?? AUSWERT_KLAUSUREN[0];

/** Schlüssel in user_settings.notenrechner */
export const eintragSchluessel = (id: string) => `_klausur:${id}`;

/** Gespeicherten Eintrag einer Klausur aus user_settings.notenrechner lesen */
export const leseEintrag = (k: AuswertKlausur, notenrechner: unknown): Eintrag =>
  eintragSaeubern(((notenrechner ?? {}) as Record<string, unknown>)[eintragSchluessel(k.id)], k.aufgaben);

/** Punkte, Teile und Status je Aufgabe: 1 Punkt je Aufgabe, keine Minuspunkte */
export function werteAus(k: AuswertKlausur, antworten: Record<string, EigeneAntwort>, selbst: Record<string, Selbst> = {}) {
  const aufgaben = k.aufgaben.map((a) => ({ ...bewerteAufgabe(a, antworten[a.id], selbst[a.id]), teil: k.teil(a) }));
  const summe = (l: { punkte: number; max: number }[]) => ({ punkte: l.reduce((s, x) => s + x.punkte, 0), max: l.reduce((s, x) => s + x.max, 0) });
  const { punkte, max } = summe(aufgaben);
  return {
    punkte,
    max,
    prozent: max ? Math.round((punkte / max) * 1000) / 10 : 0,
    bestanden: punkte >= k.bestehenPunkte,
    eingetragen: k.aufgaben.filter((a) => istEingetragen(antworten[a.id]) || !!selbst[a.id]).length,
    teile: k.teile.map((t) => ({ teil: t.id, ...summe(aufgaben.filter((x) => x.teil === t.id)) })),
    aufgaben,
  };
}

// ------------------------------------------------------------------ Vergleich

export type VergleichSpalte = {
  userId: string;
  art: "klausur" | "simulation";
  punkte: number;
  max: number;
  bestanden: boolean;
  /** Punkte je Aufgabe (Reihenfolge der Klausur) */
  je: number[];
  am?: string;
};

/**
 * Spalten für den Vergleich, in der Reihenfolge der Personen: erst das Ergebnis aus der echten Klausur (nur das eigene
 * oder ein geteiltes, ausgewertetes), dann der erste Versuch dieser Klausur als Prüfungs-Simulation.
 */
export function vergleichSpalten(k: AuswertKlausur, ichId: string, personen: { id: string }[], eintraege: Map<string, Eintrag>, sims: SimZeile[]): VergleichSpalte[] {
  const out: VergleichSpalte[] = [];
  for (const p of personen) {
    const e = eintraege.get(p.id);
    if (e?.ausgewertet && (e.geteilt || p.id === ichId)) {
      const w = werteAus(k, e.a, e.s);
      out.push({ userId: p.id, art: "klausur", punkte: w.punkte, max: w.max, bestanden: w.bestanden, je: w.aufgaben.map((x) => x.punkte) });
    }
    const erste = sims
      .filter((s) => s.user_id === p.id && s.details.length > 0 && s.details.every((d) => d.t === k.simThema))
      .sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
    if (erste) {
      const nach = new Map(erste.details.map((d) => [d.n, detailPunkte(d)]));
      const je = k.aufgaben.map((_, i) => nach.get(i) ?? 0);
      const punkte = je.reduce((s, x) => s + x, 0);
      out.push({ userId: p.id, art: "simulation", punkte, max: k.aufgaben.reduce((s, a) => s + (a.p ?? 1), 0), bestanden: punkte >= k.bestehenPunkte, je, am: erste.created_at });
    }
  }
  return out;
}
