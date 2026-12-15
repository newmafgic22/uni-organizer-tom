// „Kurs üben“: Auswahl der Fragen eines Fachs über Dropdowns (Kapitel/Vorlesungen, Material, AFB, Fragetyp, Lernstand).
// Reine Funktionen ohne Netz und ohne React, damit Filter, Zählung und Reihenfolge testbar sind (tests/kursUeben.test.ts).
//
// Regeln (Wunsch Tom 15.12.2026):
// - innerhalb eines Dropdowns „oder“, zwischen den Dropdowns „und“
// - Kapitel und Vorlesungen sind dieselbe Auswahl in zwei Ansichten (ein Kapitel schaltet alle seine Vorlesungen)
// - jeder Eintrag zählt, wie viele Fragen er bei der übrigen Auswahl bringt
// - die Auswahl speichert, was ABGEWÄHLT ist: Neue Werte (z. B. ein Lernstand, den es vorher nicht gab) sind damit automatisch dabei

import { themaNummer } from "./lernen.ts";
import { istUebungsTitel } from "./altklausur.ts";

export type Material = "vorlesung" | "uebung" | "altklausur" | "cotutor";
export type FrageTyp = "mc" | "offen" | "rechnen";
export type Stand = "neu" | "falsch" | "teilweise" | "richtig";
/** 0 = fällig, 1 = noch nie geübt, 2 = der Rest (noch nicht wieder fällig) */
export type Gruppe = 0 | 1 | 2;

/** Eine Frage des Fachs, nur die Merkmale (der Inhalt wird paketweise nachgeladen) */
export type KursFrage = {
  /** Index in der Themenliste */
  t: number;
  /** Nummer der Frage im Katalog des Themas */
  nr: number;
  /** Vorlesung (Themen-Id), bei Altklausur/CoTutor die zugeordnete, sonst OHNE */
  v: string;
  m: Material;
  afb: 1 | 2 | 3;
  typ: FrageTyp;
  s: Stand;
  g: Gruppe;
  /** Rang innerhalb der Gruppe (kleiner = früher) */
  r: number;
  /** Gewicht für neue Fragen (klausurnah = größer) */
  w: number;
};

export const OHNE = "-";
export const DIMS = ["vorlesung", "material", "afb", "typ", "stand"] as const;
export type Dim = (typeof DIMS)[number];
/** Abgewählte Werte je Dropdown */
export type Auswahl = Record<Dim, Set<string>>;

export const MATERIAL_TEXT: Record<Material, string> = {
  vorlesung: "Fragen zur Vorlesung",
  uebung: "Übungen",
  altklausur: "Altklausuren",
  cotutor: "CoTutor",
};
export const TYP_TEXT: Record<FrageTyp, string> = { mc: "Multiple Choice", offen: "Offene Frage", rechnen: "Rechenaufgabe" };
export const STAND_TEXT: Record<Stand, string> = { neu: "Noch nie geübt", falsch: "Nicht gewusst", teilweise: "Teilweise gewusst", richtig: "Gewusst" };
export const AFB_TEXT: Record<string, string> = { "1": "AFB I", "2": "AFB II", "3": "AFB III" };
export const DIM_TEXT: Record<Dim | "kapitel", string> = {
  kapitel: "Kapitel",
  vorlesung: "Vorlesungen",
  material: "Material",
  afb: "AFB",
  typ: "Fragetyp",
  stand: "Lernstand",
};
/** feste Reihenfolge der Einträge */
export const REIHENFOLGE: Record<Exclude<Dim, "vorlesung">, string[]> = {
  material: ["vorlesung", "uebung", "altklausur", "cotutor"],
  afb: ["1", "2", "3"],
  typ: ["mc", "offen", "rechnen"],
  stand: ["neu", "falsch", "teilweise", "richtig"],
};

export const leereAuswahl = (): Auswahl => ({ vorlesung: new Set(), material: new Set(), afb: new Set(), typ: new Set(), stand: new Set() });

export function wertVon(f: KursFrage, d: Dim): string {
  switch (d) {
    case "vorlesung":
      return f.v;
    case "material":
      return f.m;
    case "afb":
      return String(f.afb);
    case "typ":
      return f.typ;
    case "stand":
      return f.s;
  }
}

/** Passt die Frage zur Auswahl? Mit `ohne` zählt dieses Dropdown nicht mit (für die Zahlen an seinen Einträgen). */
export function passt(f: KursFrage, a: Auswahl, ohne?: Dim) {
  for (const d of DIMS) if (d !== ohne && a[d].has(wertVon(f, d))) return false;
  return true;
}

export const treffer = (fragen: KursFrage[], a: Auswahl) => fragen.filter((f) => passt(f, a));

/**
 * Zahlen je Eintrag: wie viele Fragen ein Eintrag bei der übrigen Auswahl bringt (also ohne das eigene Dropdown).
 * Ein Durchlauf über alle Fragen: Scheitert eine Frage an genau einem Dropdown, zählt sie nur dort.
 */
export function zaehlen(fragen: KursFrage[], a: Auswahl) {
  const z = Object.fromEntries(DIMS.map((d) => [d, new Map<string, number>()])) as Record<Dim, Map<string, number>>;
  let gesamt = 0;
  for (const f of fragen) {
    let fehl: Dim | null = null;
    let anzahl = 0;
    for (const d of DIMS)
      if (a[d].has(wertVon(f, d))) {
        fehl = d;
        if (++anzahl > 1) break;
      }
    if (anzahl > 1) continue;
    if (anzahl === 0) gesamt++;
    for (const d of DIMS) {
      if (anzahl === 1 && d !== fehl) continue;
      const w = wertVon(f, d);
      z[d].set(w, (z[d].get(w) ?? 0) + 1);
    }
  }
  return { gesamt, je: z };
}

/** Welche Werte kommen im Fach überhaupt vor (unabhängig von der Auswahl)? */
export function vorhanden(fragen: KursFrage[]) {
  const v = Object.fromEntries(DIMS.map((d) => [d, new Set<string>()])) as Record<Dim, Set<string>>;
  for (const f of fragen) for (const d of DIMS) v[d].add(wertVon(f, d));
  return v;
}

// ---------- Kapitel = Gruppen von Vorlesungen ----------

export type KapitelGruppe = { nr: number | null; titel: string; vorlesungen: string[] };

/**
 * Vorlesungen nach Kapiteln gruppieren (nur die, die Fragen haben). Vorlesungen ohne Kapitel und „Ohne Vorlesung“
 * kommen in die letzte Gruppe „Ohne Kapitel“ (nr null).
 */
export function kapitelGruppen(kapitel: { nr: number; titel: string; themen: string[] }[], alleVorlesungen: string[], mitFragen: Set<string>): KapitelGruppe[] {
  const drin = new Set<string>();
  const gruppen: KapitelGruppe[] = [];
  for (const k of kapitel) {
    const vls = k.themen.filter((id) => mitFragen.has(id) && !drin.has(id));
    vls.forEach((id) => drin.add(id));
    if (vls.length) gruppen.push({ nr: k.nr, titel: k.titel, vorlesungen: vls });
  }
  const rest = alleVorlesungen.filter((id) => mitFragen.has(id) && !drin.has(id));
  if (mitFragen.has(OHNE)) rest.push(OHNE);
  if (rest.length) gruppen.push({ nr: null, titel: kapitel.length ? "Ohne Kapitel" : "Vorlesungen", vorlesungen: rest });
  return gruppen;
}

export type Zustand = "an" | "aus" | "teilweise";

/** Zustand einer Gruppe von Werten (Kapitel oder „Alle“): alle gewählt, keiner oder ein Teil */
export function zustand(werte: string[], aus: Set<string>): Zustand {
  const ab = werte.filter((w) => aus.has(w)).length;
  return ab === 0 ? "an" : ab === werte.length ? "aus" : "teilweise";
}

// ---------- Auswahl ändern (gibt immer eine neue Auswahl zurück) ----------

const mit = (a: Auswahl, d: Dim, aus: Set<string>): Auswahl => ({ ...a, [d]: aus });

/** Werte an- oder abwählen (ein Kapitel = alle seine Vorlesungen) */
export function schalte(a: Auswahl, d: Dim, werte: string[], an: boolean): Auswahl {
  const aus = new Set(a[d]);
  for (const w of werte) {
    if (an) aus.delete(w);
    else aus.add(w);
  }
  return mit(a, d, aus);
}

/** „nur“: nur diese Werte wählen, alle anderen des Dropdowns ab */
export const nur = (a: Auswahl, d: Dim, werte: string[], alle: string[]): Auswahl => mit(a, d, new Set(alle.filter((w) => !werte.includes(w))));
export const alleWaehlen = (a: Auswahl, d: Dim): Auswahl => mit(a, d, new Set());
export const keineWaehlen = (a: Auswahl, d: Dim, alle: string[]): Auswahl => mit(a, d, new Set(alle));

/** Ist in diesem Dropdown etwas abgewählt (bezogen auf die Werte, die es gibt)? */
export const gefiltert = (a: Auswahl, d: Dim, alle: Iterable<string>) => [...alle].some((w) => a[d].has(w));
export const irgendwasGefiltert = (a: Auswahl, v: Record<Dim, Set<string>>) => DIMS.some((d) => gefiltert(a, d, v[d]));

/** Vorwahl „Schwächen üben“: nur Fragen, die zuletzt nicht (ganz) gewusst wurden */
export const schwaechenAuswahl = (): Auswahl => ({ ...leereAuswahl(), stand: new Set(["neu", "richtig"]) });

/** Kurzer Text, was gewählt ist („1, 2“, „nicht gewusst“), für die Knöpfe der Dropdowns */
export function kurzText(gewaehlt: string[], alle: string[], name: (w: string) => string, max = 3) {
  if (gewaehlt.length === alle.length) return "Alle";
  if (!gewaehlt.length) return "Keine";
  const namen = gewaehlt.map(name);
  return namen.length <= max ? namen.join(", ") : `${namen.slice(0, max - 1).join(", ")} +${namen.length - (max - 1)}`;
}

/** Text für das AFB-Dropdown ohne doppeltes „AFB“: „I, II“ (der Knopf zeigt davor schon „AFB“) */
export function afbText(werte: string[], aus: Set<string>) {
  const an = werte.filter((w) => !aus.has(w));
  return kurzText(an, werte, (w) => AFB_TEXT[w]?.replace(/^AFB\s*/, "") ?? w);
}

/** Text für das Kapitel-Dropdown: ganze Kapitel als Nummer, angefangene mit „(teilw.)“ */
export function kapitelText(gruppen: KapitelGruppe[], aus: Set<string>) {
  const z = gruppen.map((g) => ({ g, z: zustand(g.vorlesungen, aus) }));
  if (z.every((x) => x.z === "an")) return "Alle";
  if (z.every((x) => x.z === "aus")) return "Keine";
  const name = (g: KapitelGruppe) => (g.nr === null ? "ohne" : String(g.nr));
  return z
    .filter((x) => x.z !== "aus")
    .map((x) => (x.z === "an" ? name(x.g) : `${name(x.g)} (teilw.)`))
    .join(", ");
}

// ---------- Reihenfolge ----------

/** Feste Reihenfolge: fällige zuerst, dann neue (klausurnah zuerst), dann der Rest */
export const sortiert = (l: KursFrage[]) => [...l].sort((a, b) => a.g - b.g || a.r - b.r);

/**
 * Reihenfolge einer Runde. Mit `mischen` bleibt die Grundordnung (fällig → neu → Rest) erhalten, innerhalb der Gruppen wird gemischt;
 * neue Fragen gewichtet (klausurnahe Themen kommen im Schnitt früher, Efraimidis-Spirakis).
 */
export function runde(fragen: KursFrage[], a: Auswahl, mischen: boolean, zufall: () => number = Math.random) {
  const l = treffer(fragen, a);
  if (!mischen) return sortiert(l);
  const gruppen: KursFrage[][] = [[], [], []];
  for (const f of l) gruppen[f.g].push(f);
  return gruppen.flatMap((g, i) => {
    if (i === 1) {
      const schluessel = new Map(g.map((f) => [f, Math.pow(Math.max(zufall(), 1e-12), 1 / Math.max(f.w, 0.01))]));
      return g.sort((x, y) => schluessel.get(y)! - schluessel.get(x)!);
    }
    for (let j = g.length - 1; j > 0; j--) {
      const k = Math.floor(zufall() * (j + 1));
      [g[j], g[k]] = [g[k], g[j]];
    }
    return g;
  });
}

/** Neuer Lernstand nach einer Antwort (für die nächste Runde, ohne neu zu laden) */
export function nachAntwort(f: KursFrage, b: "richtig" | "teilweise" | "falsch", rang: number): KursFrage {
  return { ...f, s: b, g: b === "falsch" ? 0 : 2, r: rang };
}

// ---------- Aufbau aus den Lernthemen (Server) ----------

type Frage = { optionen?: unknown[]; schritte?: unknown[]; antwort?: string; quelle?: string; zahl?: unknown; afb?: number; stelle_thema?: string; vorlesung?: string };

/** Fragetyp: MC hat Antwortmöglichkeiten, Rechenaufgaben haben einen Rechenweg oder nur eine Zahl als Lösung */
export function frageTyp(f: Frage): FrageTyp {
  if (f.optionen?.length) return "mc";
  if (f.zahl !== undefined && f.zahl !== null) return "rechnen";
  if (f.schritte?.length) return "rechnen";
  if (/rechen/i.test(f.quelle ?? "")) return "rechnen";
  if (/^[-−]?\s*[\d.,]+\s*(%|€|euro|mrd\.?|mio\.?|stück|einheiten)?\.?$/i.test((f.antwort ?? "").trim())) return "rechnen";
  return "offen";
}

export function materialVon(t: { titel: string; art?: string | null }, kursName = ""): Material {
  if (t.art === "altklausur") return /^CoTutor/i.test(t.titel) ? "cotutor" : istUebungsTitel(t.titel) ? "uebung" : "altklausur";
  if (/^(?:Übung|Uebung|Tutorium)\b/i.test(themaNummer(t.titel) ?? t.titel) || /übung|uebung|tutorium|\[Ü\]/i.test(kursName)) return "uebung";
  return "vorlesung";
}

/**
 * Vorlesung einer Altklausur-/CoTutor-Frage: stelle_thema, sonst über die Nummer im Feld „vorlesung“ („VL 04“).
 * Ohne passende Vorlesung des Fachs: OHNE (eigener Eintrag „Ohne Vorlesung“, damit nichts still verschwindet).
 */
export function vorlesungVon(f: Frage, vorlesungen: Map<string, string>, nachNummer: Map<string, string>): string {
  if (f.stelle_thema && vorlesungen.has(f.stelle_thema)) return f.stelle_thema;
  const n = f.vorlesung ? vorlesungsNummer(f.vorlesung) : null;
  return (n && nachNummer.get(n)) || OHNE;
}

/** Nummer einer Vorlesung, auch in Kurzform und bei aufgeräumten Titeln („VL 4“, „VL 01 – Einführung“, „Vorlesung 04“ → „VL 04“) */
export const vorlesungsNummer = (titel: string) => {
  const vl = titel.match(/^\s*VL\s*0?(\d{1,2})\b/i);
  return vl ? `VL ${vl[1].padStart(2, "0")}` : themaNummer(titel);
};

export type StatusZeile = { thema_id: string; nr: number; faellig: boolean; neu: boolean; faellig_am: number; klausur: number; letzte?: "richtig" | "teilweise" | "falsch" | null };

/**
 * Baut die Fragenliste eines Fachs. themen: fertige Lernthemen mit Katalog; status: aus fragenStatus (src/lib/wiederholen.ts).
 * Rang: fällige nach Klausurnähe und Überfälligkeit, neue nach Klausurnähe und Gewicht, der Rest nach dem nächsten Termin.
 */
export function kursFragen(
  themen: { id: string; titel: string; art?: string | null; course_id: string; katalog?: unknown[] | null }[],
  status: StatusZeile[],
  opt: { kursNamen?: Map<string, string>; gewicht?: Map<string, number> } = {},
): KursFrage[] {
  const idx = new Map(themen.map((t, i) => [t.id, i]));
  const vls = themen.filter((t) => t.art !== "altklausur");
  const vorlesungen = new Map(vls.map((t) => [t.id, t.titel]));
  const nachNummer = new Map<string, string>();
  const doppelt = new Set<string>();
  for (const t of vls) {
    const n = vorlesungsNummer(t.titel);
    if (!n) continue;
    if (nachNummer.has(n)) doppelt.add(n);
    nachNummer.set(n, t.id);
  }
  for (const n of doppelt) nachNummer.delete(n);
  const nachThema = new Map(themen.map((t) => [t.id, t]));

  const out: (KursFrage & { _sort: number[] })[] = [];
  for (const s of status) {
    const t = nachThema.get(s.thema_id);
    if (!t) continue;
    const f = ((t.katalog ?? []) as Frage[])[s.nr];
    if (!f) continue;
    const art = t.art ?? "vorlesung";
    const v = art === "altklausur" ? vorlesungVon(f, vorlesungen, nachNummer) : t.id;
    const g: Gruppe = s.faellig ? 0 : s.neu ? 1 : 2;
    const w = opt.gewicht?.get(t.id) ?? 1;
    const afb = f.afb === 2 || f.afb === 3 ? f.afb : 1;
    out.push({
      t: idx.get(t.id)!,
      nr: s.nr,
      v,
      m: materialVon(t, opt.kursNamen?.get(t.course_id)),
      afb,
      typ: frageTyp(f),
      s: s.neu ? "neu" : (s.letzte ?? "falsch"),
      g,
      r: 0,
      w,
      _sort: g === 0 ? [s.klausur, s.faellig_am] : g === 1 ? [s.klausur, -w] : [s.faellig_am, s.klausur],
    });
  }
  const vergleich = (a: number[], b: number[]) => {
    for (let i = 0; i < a.length; i++) {
      const x = a[i],
        y = b[i];
      if (x === y) continue;
      if (x === Infinity) return 1;
      if (y === Infinity) return -1;
      return x - y;
    }
    return 0;
  };
  // stabile Sortierung je Gruppe, Rang = Position
  const sortiertListe = [...out].sort((a, b) => a.g - b.g || vergleich(a._sort, b._sort));
  sortiertListe.forEach((f, i) => (f.r = i));
  return sortiertListe.map(({ _sort, ...f }) => (void _sort, f));
}

/** Schlüssel einer Frage für das Nachladen: "<themaId>#<nr>" */
export const schluessel = (themaId: string, nr: number) => `${themaId}#${nr}`;
export function ausSchluessel(k: string): [string, number] | null {
  const i = k.lastIndexOf("#");
  if (i < 1) return null;
  const nr = Number(k.slice(i + 1));
  return Number.isInteger(nr) && nr >= 0 ? [k.slice(0, i), nr] : null;
}
