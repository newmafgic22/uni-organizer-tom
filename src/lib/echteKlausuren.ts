// Echte Klausuren, die nach dem Schreiben eingetragen wurden (Fragen + Lösungen).
// Jede Klausur hier wird automatisch gegen unser Lernmaterial abgeglichen (Bericht „Vorbereitung vs. Klausur“,
// /lernen/kalibrierung) und verfeinert die fachübergreifenden Faustregeln (src/lib/kalibrierung.ts).
// Neue Klausur eintragen: Aufgaben wie in gvwlKlausur2026.ts anlegen und hier ergänzen; Vorlesung je Aufgabe
// möglichst angeben (genau wie der Titel des Lernthemas), sonst wird sie über die ähnlichsten Fragen geschätzt.
import { GVWL_KLAUSUR_2026, KLAUSUR_2026_ID, KLAUSUR_2026_NR, KLAUSUR_2026_TITEL, teilVon } from "./gvwlKlausur2026.ts";
import { ANA_2026_ID, ANA_2026_NR, ANA_2026_TITEL, ANA_KLAUSUR_2026 } from "./ana/klausur2026.ts";
import type { EchteKlausurAufgabe } from "./kalibrierung.ts";

export type EchteKlausur = {
  id: string;
  /** Kurzname des Fachs, z. B. "GVWL" */
  fach: string;
  /** erkennt die Kurse des Fachs am Namen */
  kursPasst: RegExp;
  titel: string;
  /** Tag der Klausur (YYYY-MM-DD) */
  datum: string;
  aufgaben: EchteKlausurAufgabe[];
  /** Nummer dieser Klausur unter den festen Klausuren (wird beim Abgleich nicht als Probeklausur gezählt) */
  festNr?: number;
  /**
   * erkennt dieselbe Klausur im aufbereiteten Material (Titel des Lernthemas): zählt beim Abgleich nicht als
   * Vorbereitung und steht unter „Altklausuren üben“ nur einmal
   */
  imMaterial?: RegExp;
  /** Version, die der Besitzer der Kurse (Tom) geschrieben hat, wie im Titel des Lernthemas */
  geschrieben?: string;
  /** Seite zum Eintragen der eigenen Antworten */
  eintragen?: string;
};

// Vorlesung je Aufgabe der GVWL-Klausur (Titel der Lernthemen)
const GVWL_VL: Record<string, string> = {
  "1.1": "VL 03 (Teil 1) – Der Wettbewerbsmarkt – Angebot, Nachfrage und Preiselastizitäten",
  "1.2": "VL 02 – Opportunitätskosten und bilateraler Handel",
  "1.3": "VL 04 – Der Wettbewerbsmarkt – Anwendungen und Eigenschaften",
  "1.4": "VL 08 – Informationsökonomik: asymmetrische Information",
  "1.5": "VL 05 (Teil 1) – Unternehmen in Wettbewerbsmärkten – Produktions- und Kostenfunktionen",
  "1.6": "VL 06 (Teil 2) – Monopolistische Konkurrenz",
  "1.7": "VL 07 – Oligopol und strategische Interaktion",
  "1.8": "VL 09 – Güterkategorien",
  "1.9": "VL 10 – Grundbegriffe: Welche Steuerarten gibt es?",
  "1.10": "VL 05 (Teil 1) – Unternehmen in Wettbewerbsmärkten – Produktions- und Kostenfunktionen",
  "1.11": "VL 01 – Einführung",
  "2.1": "VL 05 (Teil 1) – Unternehmen in Wettbewerbsmärkten – Produktions- und Kostenfunktionen",
  "2.2": "VL 11 – Internationaler Handel und Handelspolitik",
  "2.3": "VL 06 (Teil 1) – Monopol: Definition und Ursachen",
  "2.4": "VL 04 – Der Wettbewerbsmarkt – Anwendungen und Eigenschaften",
  "3.1": "Kapitel 23 – Volkswirtschaftliche Gesamtrechnung",
  "3.2": "Kapitel 34 – Gesamtwirtschaftliche Nachfrage und gesamtwirtschaftliches Angebot",
  "3.3": "Kapitel 24 – Verbraucherpreisindex",
  "3.4": "Kapitel 26 – Sparen und Investition",
  "3.5": "Kapitel 26 – Sparen und Investition",
  "3.6": "Kapitel 28 – Arbeitslosigkeit",
  "3.7": "Kapitel 30 – Geldmengenwachstum und Inflation",
  "3.8": "Kapitel 30 – Geldmengenwachstum und Inflation",
  "3.9": "Kapitel 25 – Produktion und Wachstum",
  "3.10": "Kapitel 34 – Gesamtwirtschaftliche Nachfrage und gesamtwirtschaftliches Angebot",
  "3.11": "Kapitel 29 – Das monetäre System",
  "4.1": "Kapitel 23 – Volkswirtschaftliche Gesamtrechnung",
  "4.2": "Kapitel 25 – Produktion und Wachstum",
  "4.3": "Kapitel 23 – Volkswirtschaftliche Gesamtrechnung",
  "4.4": "Kapitel 28 – Arbeitslosigkeit",
};

// Vorlesung je Aufgabe der Analysis-Klausur: erster Teil des Themas → Titel des Lernthemas
const ANA_VL: Record<string, string> = {
  "Aussagenlogik": "Foliensatz 0 – Aussagenlogik",
  "Mengen und Funktionen": "Foliensatz 1 – Mengen und Funktionen",
  "Grenzwerte und Stetigkeit": "Foliensatz 2 – Funktionale Grenzwerte",
  "Handwerkszeug": "Foliensatz 3 – Mathematisches Handwerkszeug",
  "Optimierung ohne Nebenbedingungen": "Foliensatz 4 – Multivariate Optimierung ohne Nebenbedingungen",
  "Optimierung mit Nebenbedingungen": "Foliensatz 5 – Optimierung mit Gleichungsnebenbedingungen",
};

export const ECHTE_KLAUSUREN: EchteKlausur[] = [
  {
    id: KLAUSUR_2026_ID,
    fach: "GVWL",
    kursPasst: /volkswirtschaft/i,
    titel: KLAUSUR_2026_TITEL,
    datum: "2026-12-12",
    festNr: KLAUSUR_2026_NR,
    eintragen: "/lernen/klausur-auswerten",
    aufgaben: GVWL_KLAUSUR_2026.map((a) => ({
      id: a.id,
      text: [a.f, ...(a.o ?? [])].join(" "),
      typ: teilVon(a.id).endsWith("rechnen") ? "rechnen" : "mc",
      thema: a.t,
      vorlesung: GVWL_VL[a.id],
    })),
  },
  {
    id: ANA_2026_ID,
    fach: "Analysis",
    kursPasst: /analysis/i,
    titel: ANA_2026_TITEL,
    datum: "2026-12-17",
    festNr: ANA_2026_NR,
    // Version A und B kamen automatisch aus den Kursdateien, als „Altklausur 2026 (Version A)“ und „(Version B)“
    imMaterial: /^Altklausur 2026( \(Version [AB]\))?$/,
    geschrieben: "Version B",
    eintragen: `/lernen/klausur-auswerten?klausur=${ANA_2026_ID}`,
    aufgaben: ANA_KLAUSUR_2026.map((a, i) => ({ id: String(i + 1), text: [a.f, ...(a.o ?? [])].join(" "), typ: "mc", thema: a.t, vorlesung: ANA_VL[a.t.split(" · ")[0]] })),
  },
];

export const echteKlausur = (id: string | undefined) => ECHTE_KLAUSUREN.find((k) => k.id === id) ?? ECHTE_KLAUSUREN[0];
/**
 * Aufbereitete Version einer echten Klausur in der Altklausuren-Liste: eindeutige Beschriftung und Rang
 * (0 = selbst geschriebene Version, 1 = andere Version). null = normale Altklausur.
 */
export function echteVersion(kursName: string, titel: string, wessen: string): { rang: 0 | 1; text: string } | null {
  const e = echteKlausurenFuer(kursName).find((k) => k.imMaterial?.test(titel.trim()));
  if (!e) return null;
  const version = titel.match(/\((Version [AB])\)/)?.[1];
  const eigene = !!version && version === e.geschrieben;
  const tag = e.datum.split("-").reverse().join(".");
  return { rang: eigene ? 0 : 1, text: `Klausur ${tag}${version ? `, ${version}` : ""}${eigene ? ` (${wessen} Klausur)` : ""}` };
}

export const echteKlausurenFuer = (kursName: string) => ECHTE_KLAUSUREN.filter((k) => k.kursPasst.test(kursName));
