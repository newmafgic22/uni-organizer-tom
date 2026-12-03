// Quizduell: Punkte, Ablauf (Phasen) und Fragenauswahl. Reine Funktionen (getestet in tests/duell.test.ts).

export type Bewertung = "richtig" | "teilweise" | "falsch";
export type DuellFrage = { t: string; n: number };

export type Duell = {
  id: string;
  von: string;
  gegen: string;
  modus: "live" | "async";
  titel: string;
  fragen: DuellFrage[];
  sekunden: number;
  status: "offen" | "laeuft" | "fertig" | "abgelehnt" | "abgebrochen";
  frage: number;
  frage_start: string | null;
  created_at: string;
  fertig_at: string | null;
  /** Wette: Münzen-Einsatz je Person und optional ein echter Einsatz als Text */
  einsatz?: number;
  wette?: string | null;
};

export type DuellAntwort = {
  duell_id: string;
  user_id: string;
  idx: number;
  gewaehlt: number[] | null;
  ms: number | null;
  bewertung: Bewertung | null;
  punkte: number;
  bereit: boolean;
  antwort?: string | null;
  feedback?: string | null;
  joker?: string | null;
};

/** Nach der Auflösung: so lange wartet die Show höchstens auf den anderen, dann darf jeder weiterschalten */
export const WARTEN_NACH_FRIST_MS = 30_000;
/** Countdown vor jeder Frage (live) */
export const COUNTDOWN_MS = 3_000;

/** MC wie in der Abfrage: alles richtig → gewusst, eine Aussage falsch eingeschätzt → teilweise */
export function mcBewertung(optionen: { richtig: boolean }[], gewaehlt: number[]): Bewertung {
  let fehler = 0;
  optionen.forEach((o, i) => {
    if (o.richtig !== gewaehlt.includes(i)) fehler++;
  });
  return fehler === 0 ? "richtig" : fehler === 1 ? "teilweise" : "falsch";
}

/**
 * Punkte einer Antwort: gewusst 100, teilweise 50, nicht gewusst 0.
 * Tempo-Bonus bis +50 nur bei Multiple Choice (dort ist die Antwortzeit ehrlich messbar).
 */
export function punkteFuer(b: Bewertung | null, ms: number | null, sekunden: number, mc: boolean) {
  if (b === "richtig") {
    const bonus = mc && ms !== null ? Math.round(50 * Math.max(0, 1 - ms / (sekunden * 1000))) : 0;
    return 100 + bonus;
  }
  return b === "teilweise" ? 50 : 0;
}

export type LivePhase = "lobby" | "countdown" | "frage" | "aufloesung" | "ende" | "vorbei";

/** Live-Phase aus dem gespeicherten Stand (jetzt = Serverzeit) */
export function livePhase(d: Pick<Duell, "status" | "frage" | "frage_start" | "sekunden" | "von" | "gegen">, antworten: DuellAntwort[], jetzt: number): LivePhase {
  if (d.status === "offen") return "lobby";
  if (d.status === "fertig") return "ende";
  if (d.status !== "laeuft") return "vorbei";
  const start = d.frage_start ? Date.parse(d.frage_start) : 0;
  if (jetzt < start) return "countdown";
  const hier = antworten.filter((a) => a.idx === d.frage);
  const beide = [d.von, d.gegen].every((u) => hier.some((a) => a.user_id === u));
  if (beide || jetzt >= start + d.sekunden * 1000) return "aufloesung";
  return "frage";
}

/** Darf die Live-Show zur nächsten Frage? (beide bereit oder lange genug gewartet) */
export function darfWeiter(d: Pick<Duell, "frage" | "frage_start" | "sekunden" | "von" | "gegen">, antworten: DuellAntwort[], jetzt: number) {
  const hier = antworten.filter((a) => a.idx === d.frage);
  const beideBereit = [d.von, d.gegen].every((u) => hier.some((a) => a.user_id === u && a.bereit));
  const frist = (d.frage_start ? Date.parse(d.frage_start) : 0) + d.sekunden * 1000 + WARTEN_NACH_FRIST_MS;
  return beideBereit || jetzt >= frist;
}

/** Herausforderung (async): an welcher Frage ist die Person gerade? (= erste ohne "bereit") */
export function eigenerStand(antworten: DuellAntwort[], userId: string, anzahl: number) {
  for (let i = 0; i < anzahl; i++) if (!antworten.some((a) => a.user_id === userId && a.idx === i && a.bereit)) return i;
  return anzahl;
}

export function summe(antworten: DuellAntwort[], userId: string) {
  return antworten.filter((a) => a.user_id === userId).reduce((s, a) => s + a.punkte, 0);
}

/** Gewinner (user id) oder null bei Gleichstand */
export function gewinner(d: Pick<Duell, "von" | "gegen">, antworten: DuellAntwort[]) {
  const a = summe(antworten, d.von);
  const b = summe(antworten, d.gegen);
  return a === b ? null : a > b ? d.von : d.gegen;
}

/** Zufällige Auswahl ohne Wiederholung (Fisher-Yates auf einer Kopie) */
export function zufallsAuswahl<T>(liste: T[], anzahl: number, zufall: () => number = Math.random): T[] {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l.slice(0, anzahl);
}

/**
 * Fragen fürs Duell wählen. "luecken": zuerst Fragen, die keiner von beiden zuletzt gewusst hat
 * (gemeinsame Lücken = lohnt sich am meisten), aufgefüllt mit Zufallsfragen.
 */
export function waehleFragen(
  kandidaten: DuellFrage[],
  anzahl: number,
  art: "zufall" | "luecken",
  sitzt: (f: DuellFrage) => boolean,
  zufall: () => number = Math.random,
): DuellFrage[] {
  if (art === "zufall") return zufallsAuswahl(kandidaten, anzahl, zufall);
  const luecken = kandidaten.filter((f) => !sitzt(f));
  const erst = zufallsAuswahl(luecken, anzahl, zufall);
  if (erst.length >= anzahl) return erst;
  const rest = zufallsAuswahl(kandidaten.filter((f) => sitzt(f)), anzahl - erst.length, zufall);
  return zufallsAuswahl([...erst, ...rest], anzahl, zufall);
}
