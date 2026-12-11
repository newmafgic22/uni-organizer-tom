// Verlauf, Notenschnitt, Schwachstellen und Vergleich der Prüfungs-Simulationen (reine Logik, ohne Datenbank).
// Die Prognose-Note ist die Note, die am Ende jeder Simulation angezeigt wird (gespeichert in simulationen.note).
import { punkteFuer, type SimBewertung } from "./simulation.ts";

/** Eine Frage in einer gespeicherten Simulation (simulationen.details) */
export type SimDetailGespeichert = {
  t: string;
  n: number;
  art?: "katalog" | "aufgabe";
  afb?: number;
  b: SimBewertung;
  max: number;
  /** genau erreichte Punkte (Kreuz-Aufgaben) */
  p?: number;
  /** eigene Antwort: angekreuzte Optionen oder Text/Zahl (erst seit 12.12.2026 gespeichert) */
  a?: number[] | string;
  /** Rückmeldung der KI bei offenen Antworten */
  kf?: string;
};

export type SimZeile = {
  id: string;
  user_id: string;
  course_id: string | null;
  runde_id: string | null;
  created_at: string;
  minuten: number;
  dauer_sek: number;
  punkte: number;
  gesamt: number;
  note: number;
  details: SimDetailGespeichert[];
};

/** Zahlen aus der Datenbank kommen bei numeric als Text */
export function simZeile(x: Record<string, unknown>): SimZeile {
  return {
    id: String(x.id),
    user_id: String(x.user_id),
    course_id: (x.course_id as string | null) ?? null,
    runde_id: (x.runde_id as string | null) ?? null,
    created_at: String(x.created_at),
    minuten: Number(x.minuten) || 0,
    dauer_sek: Number(x.dauer_sek) || 0,
    punkte: Number(x.punkte) || 0,
    gesamt: Number(x.gesamt) || 0,
    note: Number(x.note) || 5,
    details: Array.isArray(x.details) ? (x.details as SimDetailGespeichert[]) : [],
  };
}

export const prozentVon = (s: { punkte: number; gesamt: number }) => (s.gesamt > 0 ? (s.punkte / s.gesamt) * 100 : 0);

/** Erreichte Punkte einer Frage */
export const detailPunkte = (d: SimDetailGespeichert) => (typeof d.p === "number" ? d.p : punkteFuer(d.b, d.max));

/** Feste Probeklausur ("gvwl:3") oder gemischte Fragen aus dem Lernmaterial */
export function klausurName(details: SimDetailGespeichert[], festeTitel: (t: string) => string | null): string {
  const t = details[0]?.t ?? "";
  return festeTitel(t) ?? `Gemischt, ${details.length} Fragen`;
}

export type FachSchnitt = { fach: string; anzahl: number; schnitt: number; beste: number; letzte: number; letzteAm: string; schnittProzent: number };

const runden2 = (x: number) => Math.round(x * 100) / 100;

/** Schnitt der Prognose-Noten je Fach (alle Versuche gleich gewichtet) und gesamt (jedes Fach gleich gewichtet, keine ECTS) */
export function notenSchnitt(sims: SimZeile[], fachVon: (s: SimZeile) => string | null) {
  const proFach = new Map<string, SimZeile[]>();
  for (const s of sims) {
    const f = fachVon(s);
    if (!f) continue;
    proFach.set(f, [...(proFach.get(f) ?? []), s]);
  }
  const faecher: FachSchnitt[] = [...proFach.entries()].map(([fach, l]) => {
    const sortiert = [...l].sort((a, b) => a.created_at.localeCompare(b.created_at));
    const letzte = sortiert[sortiert.length - 1];
    return {
      fach,
      anzahl: l.length,
      schnitt: runden2(l.reduce((a, s) => a + s.note, 0) / l.length),
      beste: Math.min(...l.map((s) => s.note)),
      letzte: letzte.note,
      letzteAm: letzte.created_at,
      schnittProzent: Math.round(l.reduce((a, s) => a + prozentVon(s), 0) / l.length),
    };
  });
  faecher.sort((a, b) => a.fach.localeCompare(b.fach));
  const gesamt = faecher.length ? runden2(faecher.reduce((a, f) => a + f.schnitt, 0) / faecher.length) : null;
  return { faecher, gesamt, anzahl: sims.length };
}

export type Schwachstelle = { thema: string; verloren: number; max: number; fragen: number; versuche: number; quote: number };

/** Wo gehen oft Punkte verloren? Je Thema: verlorene Punkte über alle Versuche, schlechteste Quote zuerst */
export function schwachstellen(sims: SimZeile[], themaVon: (d: SimDetailGespeichert, s: SimZeile) => string | null, min = 2): Schwachstelle[] {
  const m = new Map<string, { verloren: number; max: number; fragen: number; versuche: Set<string> }>();
  for (const s of sims)
    for (const d of s.details) {
      const th = themaVon(d, s);
      if (!th) continue;
      const x = m.get(th) ?? { verloren: 0, max: 0, fragen: 0, versuche: new Set<string>() };
      x.max += d.max;
      x.verloren += Math.max(0, d.max - detailPunkte(d));
      x.fragen += 1;
      x.versuche.add(s.id);
      m.set(th, x);
    }
  return [...m.entries()]
    .filter(([, x]) => x.fragen >= min && x.verloren > 0)
    .map(([thema, x]) => ({ thema, verloren: runden2(x.verloren), max: x.max, fragen: x.fragen, versuche: x.versuche.size, quote: Math.round((x.verloren / x.max) * 100) }))
    .sort((a, b) => b.quote - a.quote || b.verloren - a.verloren);
}

export type VerlaufPunkt = { id: string; am: string; note: number; prozent: number };

/** Fortschritt eines Fachs über die Zeit (älteste zuerst) */
export function verlaufPunkte(sims: SimZeile[]): VerlaufPunkt[] {
  return [...sims]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((s) => ({ id: s.id, am: s.created_at, note: s.note, prozent: Math.round(prozentVon(s)) }));
}

/** Trend: Schnitt der letzten drei gegen die drei davor (negativ = besser geworden, Noten werden kleiner) */
export function trend(punkte: VerlaufPunkt[]): number | null {
  if (punkte.length < 4) return null;
  const n = Math.min(3, Math.floor(punkte.length / 2));
  const neu = punkte.slice(-n);
  const alt = punkte.slice(-2 * n, -n);
  const s = (l: VerlaufPunkt[]) => l.reduce((a, p) => a + p.note, 0) / l.length;
  return runden2(s(neu) - s(alt));
}

// ------------------------------------------------------------------ Vergleich und Duell

export type FachDuell = { fach: string; schnitte: Record<string, number | null>; sieger: string | null };

/** Je Fach: wer hat den besseren Schnitt? Gleichstand oder nur einer hat geschrieben → kein Sieger */
export function fachDuelle(personen: string[], schnitte: Record<string, FachSchnitt[]>): FachDuell[] {
  const faecher = [...new Set(personen.flatMap((p) => (schnitte[p] ?? []).map((f) => f.fach)))].sort();
  return faecher.map((fach) => {
    const s: Record<string, number | null> = {};
    for (const p of personen) s[p] = (schnitte[p] ?? []).find((f) => f.fach === fach)?.schnitt ?? null;
    const mit = personen.filter((p) => s[p] !== null);
    let sieger: string | null = null;
    if (mit.length >= 2) {
      const best = Math.min(...mit.map((p) => s[p]!));
      const vorne = mit.filter((p) => s[p] === best);
      sieger = vorne.length === 1 ? vorne[0] : null;
    }
    return { fach, schnitte: s, sieger };
  });
}

export type RundenDuell = { rundeId: string; am: string; fach: string | null; ergebnisse: { user_id: string; note: number; punkte: number; gesamt: number; simId: string }[]; sieger: string | null };

/** Gemeinsam geschriebene Simulationen: wer hatte mehr Punkte? (je Person der erste Versuch der Runde) */
export function rundenDuelle(sims: SimZeile[], fachVon: (s: SimZeile) => string | null): RundenDuell[] {
  const m = new Map<string, SimZeile[]>();
  for (const s of sims) if (s.runde_id) m.set(s.runde_id, [...(m.get(s.runde_id) ?? []), s]);
  const out: RundenDuell[] = [];
  for (const [rundeId, l] of m) {
    const proPerson = new Map<string, SimZeile>();
    for (const s of [...l].sort((a, b) => a.created_at.localeCompare(b.created_at))) if (!proPerson.has(s.user_id)) proPerson.set(s.user_id, s);
    if (proPerson.size < 2) continue;
    const erg = [...proPerson.values()].map((s) => ({ user_id: s.user_id, note: s.note, punkte: s.punkte, gesamt: s.gesamt, simId: s.id }));
    const best = Math.max(...erg.map((e) => e.punkte));
    const vorne = erg.filter((e) => e.punkte === best);
    out.push({ rundeId, am: l[0].created_at, fach: fachVon(l[0]), ergebnisse: erg.sort((a, b) => b.punkte - a.punkte), sieger: vorne.length === 1 ? vorne[0].user_id : null });
  }
  return out.sort((a, b) => b.am.localeCompare(a.am));
}

export type SimRang = { user_id: string; fachSiege: number; rundenSiege: number; gesamt: number | null; anzahl: number; punkte: number };

/** Rangliste der Simulationen: zuerst Fach-Siege + Runden-Siege, dann der bessere Gesamtschnitt, dann mehr Versuche */
export function simRangliste(personen: string[], gesamt: Record<string, number | null>, anzahl: Record<string, number>, faecher: FachDuell[], runden: RundenDuell[]): SimRang[] {
  return personen
    .map((p) => {
      const fachSiege = faecher.filter((f) => f.sieger === p).length;
      const rundenSiege = runden.filter((r) => r.sieger === p).length;
      return { user_id: p, fachSiege, rundenSiege, gesamt: gesamt[p] ?? null, anzahl: anzahl[p] ?? 0, punkte: fachSiege + rundenSiege };
    })
    .sort((a, b) => b.punkte - a.punkte || (a.gesamt ?? 9) - (b.gesamt ?? 9) || b.anzahl - a.anzahl);
}

/** Antwort fürs Speichern aufräumen: Kreuze als Zahlen 0–9, Text höchstens 2000 Zeichen */
export function antwortSauber(a: unknown): number[] | string | undefined {
  if (Array.isArray(a)) {
    const l = [...new Set(a.map(Number).filter((x) => Number.isInteger(x) && x >= 0 && x < 10))].sort((x, y) => x - y);
    return l;
  }
  if (typeof a === "string") {
    const t = a.trim().slice(0, 2000);
    return t || undefined;
  }
  return undefined;
}

/** Datum für Listen, deutsche Zeit */
export function datumKurz(iso: string) {
  return new Date(iso).toLocaleString("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export const schnittText = (n: number | null) => (n === null ? "–" : n.toFixed(2).replace(".", ","));
