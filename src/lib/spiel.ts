// Gamification: Level, Abzeichen-Stufen I–V, Wochen-Challenges, Tages-Quiz, Saison-Pokal, Klausur-Bosse, Profil-Belohnungen.
// Reine Funktionen (getestet in tests/spiel.test.ts). Geladen wird in src/lib/spielDaten.ts.

import { ARTIKEL } from "./shop.ts";

function plusTage(key: string, n: number) {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// ---------- Zufall mit Startwert (gleich für alle, z. B. Tages-Quiz und Challenges) ----------

export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function zufallAus(seed: string) {
  let a = hash(seed) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mischen<T>(liste: T[], zufall: () => number) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

const wochentag = (tag: string) => (new Date(`${tag}T12:00:00Z`).getUTCDay() + 6) % 7; // 0 = Mo
export const montagVon = (tag: string) => plusTage(tag, -wochentag(tag));

// ---------- Level ----------

/** XP, die man für ein Level insgesamt braucht: 0, 100, 300, 600, 1.000, … (jedes Level 100 XP mehr als das davor) */
export const xpFuerLevel = (level: number) => 50 * level * (level - 1);

export const TITEL: { ab: number; emoji: string; titel: string }[] = [
  { ab: 1, emoji: "🐣", titel: "Ersti" },
  { ab: 3, emoji: "🎒", titel: "Hörsaal-Hopper" },
  { ab: 5, emoji: "🗂️", titel: "Karteikarten-Kämpfer" },
  { ab: 7, emoji: "📚", titel: "Bibliotheks-Stammgast" },
  { ab: 10, emoji: "🧩", titel: "Klausur-Taktiker" },
  { ab: 13, emoji: "🎯", titel: "Notenjäger" },
  { ab: 16, emoji: "🧑‍🏫", titel: "Tutor-Material" },
  { ab: 20, emoji: "🏛️", titel: "Hörsaal-Legende" },
  { ab: 25, emoji: "🧠", titel: "Professoren-Schreck" },
  { ab: 30, emoji: "🎓", titel: "Ehrendoktor" },
  { ab: 40, emoji: "👑", titel: "Uni-Legende" },
];

export type Level = { level: number; emoji: string; titel: string; xp: number; ab: number; bis: number; prozent: number; naechsterTitel: { ab: number; titel: string; emoji: string } | null };

export function levelVon(xp: number): Level {
  let level = 1;
  while (xpFuerLevel(level + 1) <= xp) level++;
  const t = [...TITEL].reverse().find((x) => level >= x.ab)!;
  const ab = xpFuerLevel(level);
  const bis = xpFuerLevel(level + 1);
  return {
    level,
    emoji: t.emoji,
    titel: t.titel,
    xp,
    ab,
    bis,
    prozent: Math.floor(((xp - ab) / (bis - ab)) * 100),
    naechsterTitel: TITEL.find((x) => x.ab > level) ?? null,
  };
}

// ---------- Abzeichen mit Stufen I–V ----------

export const STUFEN = ["I", "II", "III", "IV", "V"] as const;

export type Werte = {
  fragenGesamt: number;
  besterTag: number;
  besteWoche: number;
  lernzeitBesterTagMin: number;
  besteSerie: number;
  nacht: number;
  frueh: number;
  scharfWochen: number;
  faecherWoche: number;
  bestesFach: number;
  duelle: number;
  siege: number;
  perfekt: number;
  blitz: number;
  quizPerfekt: number;
  challenges: number;
  bossHerzen: number;
};
export const KEINE_WERTE: Werte = {
  fragenGesamt: 0, besterTag: 0, besteWoche: 0, lernzeitBesterTagMin: 0, besteSerie: 0, nacht: 0, frueh: 0, scharfWochen: 0,
  faecherWoche: 0, bestesFach: 0, duelle: 0, siege: 0, perfekt: 0, blitz: 0, quizPerfekt: 0, challenges: 0, bossHerzen: 0,
};

type Familie = { id: string; emoji: string; titel: string; gruppe: string; wert: keyof Werte; stufen: [number, number, number, number, number]; text: (z: string) => string };

const zahl = (n: number) => n.toLocaleString("de-DE");

export const FAMILIEN: Familie[] = [
  { id: "buecher", emoji: "📚", titel: "Bücherwurm", gruppe: "Fleiß", wert: "fragenGesamt", stufen: [50, 500, 1000, 2500, 5000], text: (z) => `${z} Fragen insgesamt` },
  { id: "marathon", emoji: "💯", titel: "Marathon", gruppe: "Fleiß", wert: "besterTag", stufen: [50, 100, 150, 250, 400], text: (z) => `${z} Fragen an einem Tag` },
  { id: "woche", emoji: "🗓️", titel: "Wochenkrieger", gruppe: "Fleiß", wert: "besteWoche", stufen: [150, 300, 500, 800, 1200], text: (z) => `${z} Fragen in einer Woche` },
  { id: "sitzfleisch", emoji: "🪑", titel: "Sitzfleisch", gruppe: "Fleiß", wert: "lernzeitBesterTagMin", stufen: [30, 60, 120, 180, 300], text: (z) => `${z} Minuten Lernzeit an einem Tag` },
  { id: "serie", emoji: "🔥", titel: "Dranbleiber", gruppe: "Dranbleiben", wert: "besteSerie", stufen: [3, 7, 14, 21, 30], text: (z) => `${z} Tage am Stück mind. 10 Fragen` },
  { id: "nacht", emoji: "🦉", titel: "Nachteule", gruppe: "Dranbleiben", wert: "nacht", stufen: [50, 100, 350, 500, 1000], text: (z) => `${z} Fragen zwischen Mitternacht und 5 Uhr` },
  { id: "frueh", emoji: "🐦", titel: "Frühaufsteher", gruppe: "Dranbleiben", wert: "frueh", stufen: [50, 100, 350, 500, 1000], text: (z) => `${z} Fragen zwischen 5 und 8 Uhr` },
  { id: "treffer", emoji: "🎯", titel: "Scharfschütze", gruppe: "Können", wert: "scharfWochen", stufen: [1, 2, 3, 5, 8], text: (z) => `${z} ${z === "1" ? "Woche" : "Wochen"} mit mind. 80 % Treffern (ab 50 Fragen)` },
  { id: "allrounder", emoji: "🧭", titel: "Allrounder", gruppe: "Können", wert: "faecherWoche", stufen: [2, 3, 4, 5, 6], text: (z) => `in einer Woche ${z} Fächer geübt (je mind. 10 Fragen)` },
  { id: "fach", emoji: "🎓", titel: "Fach-Profi", gruppe: "Können", wert: "bestesFach", stufen: [20, 35, 50, 65, 80], text: (z) => `in einem Fach sitzen ${z} % der Fragen` },
  { id: "duelle", emoji: "🤺", titel: "Herausforderer", gruppe: "Duelle & Spiele", wert: "duelle", stufen: [1, 5, 10, 25, 50], text: (z) => `${z} Quizduelle gespielt` },
  { id: "siege", emoji: "👑", titel: "Quizkönig", gruppe: "Duelle & Spiele", wert: "siege", stufen: [1, 3, 10, 20, 40], text: (z) => `${z} Quizduelle gewonnen` },
  { id: "perfekt", emoji: "💎", titel: "Lupenrein", gruppe: "Duelle & Spiele", wert: "perfekt", stufen: [1, 2, 3, 5, 10], text: (z) => `${z}× ein Quizduell mit allen Fragen gewusst` },
  { id: "blitz", emoji: "⚡", titel: "Blitzmerker", gruppe: "Duelle & Spiele", wert: "blitz", stufen: [10, 25, 50, 100, 200], text: (z) => `${z}× Multiple Choice im Duell in unter 3 s gewusst` },
  { id: "quiz", emoji: "🟩", titel: "Rätselfuchs", gruppe: "Duelle & Spiele", wert: "quizPerfekt", stufen: [1, 3, 7, 15, 30], text: (z) => `${z}× Tages-Quiz mit 3 von 3` },
  { id: "challenge", emoji: "🏅", titel: "Challenge-Jäger", gruppe: "Duelle & Spiele", wert: "challenges", stufen: [1, 3, 6, 10, 15], text: (z) => `${z} Wochen-Challenges geschafft` },
  { id: "boss", emoji: "🐉", titel: "Bossbezwinger", gruppe: "Duelle & Spiele", wert: "bossHerzen", stufen: [1, 3, 5, 10, 20], text: (z) => `${z} Boss-Herzen zerschlagen` },
];

export type StufenAbzeichen = {
  id: string;
  emoji: string;
  titel: string;
  gruppe: string;
  /** 0 = noch nicht freigeschaltet, 1–5 = Stufe I–V */
  stufe: number;
  wert: number;
  /** Ziel der nächsten Stufe (null = höchste Stufe erreicht) */
  naechstes: number | null;
  /** Text zur nächsten (oder höchsten) Stufe */
  text: string;
  /** Fortschritt zur nächsten Stufe in % */
  prozent: number;
  /** Alle Schwellen, z. B. für die Profilseite */
  stufen: number[];
};

export const stufenName = (titel: string, stufe: number) => (stufe > 0 ? `${titel} ${STUFEN[stufe - 1]}` : titel);

export function stufenAbzeichen(w: Werte): StufenAbzeichen[] {
  return FAMILIEN.map((f) => {
    const wert = w[f.wert];
    const stufe = f.stufen.filter((s) => wert >= s).length;
    const naechstes = stufe < 5 ? f.stufen[stufe] : null;
    const vorher = stufe > 0 ? f.stufen[stufe - 1] : 0;
    return {
      id: f.id,
      emoji: f.emoji,
      titel: f.titel,
      gruppe: f.gruppe,
      stufe,
      wert,
      naechstes,
      text: f.text(zahl(naechstes ?? f.stufen[4])),
      prozent: naechstes === null ? 100 : Math.max(0, Math.min(99, Math.floor(((wert - vorher) / (naechstes - vorher)) * 100))),
      stufen: [...f.stufen],
    };
  });
}

/** Farben der Stufen: Bronze, Silber, Gold, Platin, Diamant */
export const STUFEN_KLASSE = [
  "opacity-45 grayscale",
  "!bg-orange-100 !text-orange-900 dark:!bg-orange-500/15 dark:!text-orange-200",
  "!bg-slate-200 !text-slate-800 dark:!bg-slate-400/20 dark:!text-slate-100",
  "!bg-amber-100 !text-amber-900 dark:!bg-amber-500/20 dark:!text-amber-200",
  "!bg-cyan-100 !text-cyan-900 dark:!bg-cyan-500/20 dark:!text-cyan-200",
  "!bg-gradient-to-r !from-violet-200 !to-fuchsia-200 !text-violet-950 dark:!from-violet-500/30 dark:!to-fuchsia-500/30 dark:!text-violet-100",
];

// ---------- Wochenwerte (für Challenges) ----------

export type TagWert = { tag: string; course_id: string; richtig: number; teilweise: number; falsch: number };

export type WochenWerte = {
  fragen: number;
  /** Tage mit mind. 20 Fragen */
  tage20: number;
  /** Fächer mit mind. 20 Fragen */
  faecher20: number;
  quote: number | null;
  duelle: number;
  quizTage: number;
  lernzeitMin: number;
  besterTag: number;
  /** Fragen je Fach (Kurs-ID der Gruppe) */
  proFach: Map<string, number>;
};

export function wochenWerte(
  montag: string,
  tage: TagWert[],
  sekundenProTag: { tag: string; sekunden: number }[],
  duellTage: string[],
  quizTage: string[],
): WochenWerte {
  const ende = plusTage(montag, 7);
  const drin = (t: string) => t >= montag && t < ende;
  const w = tage.filter((t) => drin(t.tag));
  const proTag = new Map<string, number>();
  const proFach = new Map<string, number>();
  let fragen = 0;
  let punkte = 0;
  for (const t of w) {
    const n = t.richtig + t.teilweise + t.falsch;
    fragen += n;
    punkte += t.richtig + t.teilweise / 2;
    proTag.set(t.tag, (proTag.get(t.tag) ?? 0) + n);
    proFach.set(t.course_id, (proFach.get(t.course_id) ?? 0) + n);
  }
  return {
    fragen,
    tage20: [...proTag.values()].filter((n) => n >= 20).length,
    faecher20: [...proFach.values()].filter((n) => n >= 20).length,
    quote: fragen ? Math.round((punkte / fragen) * 100) : null,
    duelle: duellTage.filter(drin).length,
    quizTage: new Set(quizTage.filter(drin)).size,
    lernzeitMin: Math.floor(sekundenProTag.filter((z) => drin(z.tag)).reduce((s, z) => s + z.sekunden, 0) / 60),
    besterTag: Math.max(0, ...proTag.values()),
    proFach,
  };
}

// ---------- Wochen-Challenges ----------

export type Fokus = { kursId: string; name: string; datum: string };

export type Challenge = {
  id: string;
  emoji: string;
  titel: string;
  xp: number;
  ziel: number;
  wert: number;
  geschafft: boolean;
  /** z. B. "120/200" oder "68 % bei 40 Fragen" */
  stand: string;
  team: boolean;
};

type Vorlage = {
  id: string;
  emoji: string;
  xp: number;
  titel: (ziel: number, f?: Fokus) => string;
  ziel: (vorher: number[]) => number;
  wert: (w: WochenWerte, f?: Fokus) => number;
  stand?: (w: WochenWerte, ziel: number) => string;
};

/** Ziel wächst mit: 15 % über dem Schnitt der letzten 3 Wochen, mindestens basis (auf 25 gerundet) */
const mitwachsen = (basis: number) => (vorher: number[]) => {
  const schnitt = vorher.length ? vorher.reduce((a, b) => a + b, 0) / vorher.length : 0;
  return Math.max(basis, Math.round((schnitt * 1.15) / 25) * 25);
};

const EINZEL: Vorlage[] = [
  { id: "fragen", emoji: "📝", xp: 150, titel: (z) => `${zahl(z)} Fragen beantworten`, ziel: mitwachsen(150), wert: (w) => w.fragen },
  { id: "tage", emoji: "📅", xp: 150, titel: () => "An 5 Tagen je mind. 20 Fragen", ziel: () => 5, wert: (w) => w.tage20 },
  { id: "faecher", emoji: "🧭", xp: 120, titel: () => "In 3 Fächern je mind. 20 Fragen", ziel: () => 3, wert: (w) => w.faecher20 },
  {
    id: "quote",
    emoji: "🎯",
    xp: 150,
    titel: () => "Mind. 75 % Treffer (ab 80 Fragen)",
    ziel: () => 1,
    wert: (w) => (w.fragen >= 80 && (w.quote ?? 0) >= 75 ? 1 : 0),
    stand: (w) => (w.quote === null ? "noch keine Fragen" : `${w.quote} % bei ${w.fragen} Fragen`),
  },
  { id: "duelle", emoji: "⚔️", xp: 100, titel: () => "2 Quizduelle spielen", ziel: () => 2, wert: (w) => w.duelle },
  { id: "quiz", emoji: "🟩", xp: 100, titel: () => "Tages-Quiz an 5 Tagen spielen", ziel: () => 5, wert: (w) => w.quizTage },
  { id: "lernzeit", emoji: "⏱️", xp: 120, titel: () => "4 Stunden Lernzeit", ziel: () => 240, wert: (w) => w.lernzeitMin, stand: (w, z) => `${Math.floor(w.lernzeitMin / 60)} Std. ${w.lernzeitMin % 60} Min. / ${z / 60} Std.` },
  { id: "rekord", emoji: "🚀", xp: 100, titel: () => "Ein Tag mit mind. 80 Fragen", ziel: () => 80, wert: (w) => w.besterTag },
];

const FOKUS: Vorlage = {
  id: "fokus",
  emoji: "🔭",
  xp: 150,
  titel: (z, f) => `${zahl(z)} Fragen in ${f?.name ?? "der nächsten Klausur"}`,
  ziel: mitwachsen(100),
  wert: (w, f) => (f ? (w.proFach.get(f.kursId) ?? 0) : 0),
};

type TeamVorlage = { id: string; emoji: string; xp: number; titel: (ziel: number) => string; ziel: (vorher: number[]) => number; wert: (alle: WochenWerte[]) => number };

const TEAM: TeamVorlage[] = [
  { id: "team-fragen", emoji: "🤝", xp: 200, titel: (z) => `Zusammen ${zahl(z)} Fragen`, ziel: mitwachsen(300), wert: (a) => a.reduce((s, w) => s + w.fragen, 0) },
  { id: "team-tage", emoji: "👯", xp: 200, titel: () => "Beide an 4 Tagen je mind. 20 Fragen", ziel: () => 4, wert: (a) => Math.min(...a.map((w) => w.tage20)) },
  { id: "team-quiz", emoji: "🧩", xp: 150, titel: () => "Zusammen 8× Tages-Quiz spielen", ziel: () => 8, wert: (a) => a.reduce((s, w) => s + w.quizTage, 0) },
];

/** Welche Challenges gelten in dieser Woche? (für alle gleich, Fokus-Fach nur wenn eine Klausur in den nächsten 3 Wochen ansteht) */
export function challengeAuswahl(montag: string, fokus: Fokus | null) {
  const z = zufallAus(`challenge-${montag}`);
  const einzeln = mischen(EINZEL, z).slice(0, fokus ? 2 : 3);
  const team = mischen(TEAM, z)[0];
  return { einzeln: fokus ? [FOKUS, ...einzeln] : einzeln, team };
}

/** Nächste Klausur ab diesem Montag (innerhalb von 3 Wochen) als Fokus der Woche */
export function fokusFuer(montag: string, klausuren: Fokus[]): Fokus | null {
  return [...klausuren].sort((a, b) => a.datum.localeCompare(b.datum)).find((k) => k.datum >= montag && k.datum < plusTage(montag, 21)) ?? null;
}

const standText = (wert: number, ziel: number) => `${zahl(Math.min(wert, ziel))}/${zahl(ziel)}`;

/**
 * Challenges einer Woche für alle Personen.
 * werte(person, montag) liefert die Wochenwerte; fragenVorher(person) die Fragen der letzten 3 Wochen (für mitwachsende Ziele).
 */
export function wochenChallenges(
  montag: string,
  personen: string[],
  werte: (p: string, montag: string) => WochenWerte,
  klausuren: Fokus[],
): { proPerson: Map<string, Challenge[]>; team: Challenge } {
  const fokus = fokusFuer(montag, klausuren);
  const { einzeln, team } = challengeAuswahl(montag, fokus);
  const vorherWochen = [1, 2, 3].map((n) => plusTage(montag, -7 * n));
  const proPerson = new Map<string, Challenge[]>();
  const alle: WochenWerte[] = [];
  for (const p of personen) {
    const w = werte(p, montag);
    alle.push(w);
    const vorher = vorherWochen.map((m) => werte(p, m));
    const liste = einzeln.map((v) => {
      const hist = vorher.map((x) => v.wert(x, fokus ?? undefined));
      const ziel = v.ziel(hist.filter((x) => x > 0));
      const wert = v.wert(w, fokus ?? undefined);
      return {
        id: v.id,
        emoji: v.emoji,
        titel: v.titel(ziel, fokus ?? undefined),
        xp: v.xp,
        ziel,
        wert,
        geschafft: wert >= ziel,
        stand: v.stand ? v.stand(w, ziel) : standText(wert, ziel),
        team: false,
      };
    });
    proPerson.set(p, liste);
  }
  const histTeam = vorherWochen.map((m) => team.wert(personen.map((p) => werte(p, m)))).filter((x) => x > 0);
  const zielTeam = team.ziel(histTeam);
  const wertTeam = personen.length > 1 ? team.wert(alle) : 0;
  return {
    proPerson,
    team: { id: team.id, emoji: team.emoji, titel: team.titel(zielTeam), xp: team.xp, ziel: zielTeam, wert: wertTeam, geschafft: personen.length > 1 && wertTeam >= zielTeam, stand: standText(wertTeam, zielTeam), team: true },
  };
}

// ---------- Tages-Quiz ----------

export const QUIZ_XP = { richtig: 20, teilweise: 10, perfekt: 20 } as const;
export type QuizAntwort = { b: "richtig" | "teilweise" | "falsch"; ms: number; g?: number[] };

export function quizPunkte(antworten: QuizAntwort[]) {
  const xp = antworten.reduce((s, a) => s + (a.b === "richtig" ? QUIZ_XP.richtig : a.b === "teilweise" ? QUIZ_XP.teilweise : 0), 0);
  return xp + (antworten.length === 3 && antworten.every((a) => a.b === "richtig") ? QUIZ_XP.perfekt : 0);
}

/** 🟩🟨🟥 wie bei Wordle */
export const quizKaestchen = (antworten: QuizAntwort[]) => antworten.map((a) => (a.b === "richtig" ? "🟩" : a.b === "teilweise" ? "🟨" : "🟥")).join("");

/** Die 3 Fragen des Tages: aus verschiedenen Themen, für alle gleich (Startwert = Datum) */
export function tagesFragen<T extends { t: string; n: number }>(kandidaten: T[], tag: string, anzahl = 3): T[] {
  const sortiert = [...kandidaten].sort((a, b) => a.t.localeCompare(b.t) || a.n - b.n);
  const gemischt = mischen(sortiert, zufallAus(`tagesquiz-${tag}`));
  const out: T[] = [];
  const themen = new Set<string>();
  for (const k of gemischt) {
    if (out.length >= anzahl) break;
    if (themen.has(k.t)) continue;
    themen.add(k.t);
    out.push(k);
  }
  for (const k of gemischt) if (out.length < anzahl && !out.includes(k)) out.push(k);
  return out;
}

/** Tages-Quiz-Serie: Tage in Folge gespielt (heute zählt, sobald gespielt) */
export function quizSerie(tage: Set<string>, heute: string) {
  let n = 0;
  let t = tage.has(heute) ? heute : plusTage(heute, -1);
  while (tage.has(t)) {
    n++;
    t = plusTage(t, -1);
  }
  return n;
}

// ---------- Saison-Pokal ----------

export type Saison = { id: string; name: string; start: string; ende: string; emoji: string };

/** Saisons (später auch Semester-Saisons). ende inklusive. */
export const SAISONS: Saison[] = [{ id: "hws26-klausuren", name: "Klausuren-Saison HWS 26", start: "2026-11-30", ende: "2026-12-21", emoji: "🏆" }];

export const aktuelleSaison = (heute: string) => SAISONS.find((s) => heute >= s.start && heute <= s.ende) ?? null;
/** Zuletzt beendete Saison (für Pokal-Vergabe und Anzeige danach) */
export const letzteSaison = (heute: string) => [...SAISONS].filter((s) => heute > s.ende).sort((a, b) => b.ende.localeCompare(a.ende))[0] ?? null;

export function tageBis(heute: string, ziel: string) {
  return Math.round((Date.parse(`${ziel}T12:00:00Z`) - Date.parse(`${heute}T12:00:00Z`)) / 86_400_000);
}

// ---------- Klausur-Bosse ----------

export const BOSSE: { passt: RegExp; name: string; emoji: string; spruch: string }[] = [
  { passt: /volkswirtschaft|vwl/i, name: "Der Marktdrache", emoji: "🐉", spruch: "Angebot, Nachfrage, Inflation: er speit alles auf einmal." },
  { passt: /psycholog|bw 1/i, name: "Die Lerntheorie-Hydra", emoji: "🐍", spruch: "Für jede vergessene Theorie wachsen ihr zwei Köpfe nach." },
  { passt: /analysis/i, name: "Der Ableitungs-Golem", emoji: "🗿", spruch: "Aus Stein gemeißelt, aber nicht stetig differenzierbar." },
  { passt: /quantitativ|qm/i, name: "Der Statistik-Kraken", emoji: "🐙", spruch: "Acht Arme, acht Verteilungen, null Mitleid." },
  { passt: /wirtschaftsp|wipäd/i, name: "Der Didaktik-Titan", emoji: "🏛️", spruch: "Er prüft nicht nur, was ihr wisst, sondern wie ihr es lehren würdet." },
];
export const bossFuer = (fach: string) => BOSSE.find((b) => b.passt.test(fach)) ?? { name: "Der Klausur-Boss", emoji: "👹", spruch: "Er wartet am Klausurtag auf euch." };

/** Herzen des Bosses: bei 15, 30, 45, 60 und 75 % sitzender Fragen (Schnitt über alle) ist je eins weg. Bei 75 % ist er besiegt. */
export const HERZEN = [15, 30, 45, 60, 75];

export type BossStand = {
  /** Treffer = sitzende Fragen, über alle Personen zusammengezählt */
  treffer: number;
  /** Treffer bis zum Sieg (75 % aller Fragen × Personen) */
  noetig: number;
  /** verbleibende Lebenspunkte */
  hp: number;
  /** Schnitt sitzender Fragen in % */
  prozent: number;
  herzenWeg: number;
  besiegt: boolean;
  /** Fortschritt im aktuellen Herz (0–100) */
  herzProzent: number;
  tage: number;
  /** nötige Treffer pro Tag bis zur Klausur */
  proTag: number;
  /** Treffer je Person (für den Balken) */
  proPerson: Map<string, number>;
  heute: Map<string, number>;
  /** davon Extra-Treffer aus Boss-Items */
  items: number;
};

export function bossStand(
  fragen: number,
  personen: string[],
  sitzt: Map<string, number>,
  heute: Map<string, number>,
  tageBisKlausur: number,
  /** Extra-Treffer aus Boss-Items je Person */
  items: Map<string, number> = new Map(),
): BossStand {
  const n = Math.max(1, personen.length);
  const voll = fragen * n;
  const itemSumme = personen.reduce((s, p) => s + (items.get(p) ?? 0), 0);
  const treffer = Math.min(voll, personen.reduce((s, p) => s + Math.min(fragen, sitzt.get(p) ?? 0), 0) + itemSumme);
  const noetig = Math.ceil(voll * 0.75);
  const prozent = voll ? Math.floor((treffer / voll) * 1000) / 10 : 0;
  const herzenWeg = HERZEN.filter((h) => prozent >= h).length;
  const unten = herzenWeg > 0 ? HERZEN[herzenWeg - 1] : 0;
  const oben = HERZEN[Math.min(herzenWeg, HERZEN.length - 1)];
  const hp = Math.max(0, noetig - treffer);
  return {
    treffer,
    noetig,
    hp,
    prozent,
    herzenWeg,
    besiegt: herzenWeg >= HERZEN.length,
    herzProzent: herzenWeg >= HERZEN.length ? 100 : Math.floor(((prozent - unten) / (oben - unten)) * 100),
    tage: tageBisKlausur,
    proTag: hp > 0 ? Math.ceil(hp / Math.max(1, tageBisKlausur)) : 0,
    proPerson: new Map(personen.map((p) => [p, Math.min(fragen, sitzt.get(p) ?? 0) + (items.get(p) ?? 0)])),
    heute,
    items: itemSumme,
  };
}

export const bossLaune = (b: BossStand) =>
  b.besiegt ? "☠️ besiegt" : b.herzenWeg >= 4 ? "taumelt" : b.herzenWeg >= 2 ? "angeschlagen" : b.treffer > 0 ? "gereizt" : "ausgeruht";

// ---------- Profil: Belohnungen zum Freischalten ----------

export type Profil = {
  emoji?: string | null;
  rahmen?: string | null;
  farbe?: string | null;
  titel?: string | null;
  /** aus dem Shop */
  hintergrund?: string | null;
  animation?: string | null;
  namensfarbe?: string | null;
  theme?: string | null;
};

export type Freischaltung = { id: string; wert: string; name: string; bedingung: string; frei: boolean };

export type Erreicht = { level: number; abzeichen: StufenAbzeichen[]; pokale: number; /** gekaufte Shop-Artikel (IDs) */ gekauft?: string[] };

const hatStufe = (e: Erreicht, id: string, stufe: number) => (e.abzeichen.find((a) => a.id === id)?.stufe ?? 0) >= stufe;

const EMOJIS: [string, string, (e: Erreicht) => boolean][] = [
  ["🐣", "von Anfang an", () => true],
  ["😎", "von Anfang an", () => true],
  ["🦊", "Level 3", (e) => e.level >= 3],
  ["🐼", "Level 5", (e) => e.level >= 5],
  ["🚀", "Level 10", (e) => e.level >= 10],
  ["🦄", "Level 15", (e) => e.level >= 15],
  ["🧙", "Level 20", (e) => e.level >= 20],
  ["🦉", "Nachteule I", (e) => hatStufe(e, "nacht", 1)],
  ["🐦", "Frühaufsteher I", (e) => hatStufe(e, "frueh", 1)],
  ["🔥", "Dranbleiber II", (e) => hatStufe(e, "serie", 2)],
  ["📚", "Bücherwurm III", (e) => hatStufe(e, "buecher", 3)],
  ["⚡", "Blitzmerker II", (e) => hatStufe(e, "blitz", 2)],
  ["👑", "Quizkönig III", (e) => hatStufe(e, "siege", 3)],
  ["💎", "Lupenrein I", (e) => hatStufe(e, "perfekt", 1)],
  ["🐉", "Bossbezwinger I", (e) => hatStufe(e, "boss", 1)],
  ["🎓", "Fach-Profi V", (e) => hatStufe(e, "fach", 5)],
  ["🏆", "Saison-Pokal gewonnen", (e) => e.pokale > 0],
];

export const RAHMEN: { id: string; name: string; bedingung: string; frei: (e: Erreicht) => boolean; stil: string }[] = [
  { id: "", name: "Ohne", bedingung: "von Anfang an", frei: () => true, stil: "transparent" },
  { id: "bronze", name: "Bronze", bedingung: "Level 2", frei: (e) => e.level >= 2, stil: "linear-gradient(135deg,#f6c28b,#b5651d)" },
  { id: "silber", name: "Silber", bedingung: "Level 5", frei: (e) => e.level >= 5, stil: "linear-gradient(135deg,#f1f5f9,#94a3b8)" },
  { id: "gold", name: "Gold", bedingung: "Level 10", frei: (e) => e.level >= 10, stil: "linear-gradient(135deg,#fde68a,#d97706)" },
  { id: "feuer", name: "Feuer", bedingung: "Dranbleiber III", frei: (e) => hatStufe(e, "serie", 3), stil: "linear-gradient(135deg,#fde047,#f97316,#dc2626)" },
  { id: "nacht", name: "Mitternacht", bedingung: "Nachteule II", frei: (e) => hatStufe(e, "nacht", 2), stil: "linear-gradient(135deg,#312e81,#7c3aed,#0f172a)" },
  { id: "diamant", name: "Diamant", bedingung: "ein Abzeichen auf Stufe V", frei: (e) => e.abzeichen.some((a) => a.stufe >= 5), stil: "linear-gradient(135deg,#a5f3fc,#e0e7ff,#f5d0fe,#a5f3fc)" },
  { id: "regenbogen", name: "Regenbogen", bedingung: "Level 20", frei: (e) => e.level >= 20, stil: "conic-gradient(#ef4444,#f59e0b,#eab308,#22c55e,#06b6d4,#6366f1,#d946ef,#ef4444)" },
  { id: "pokal", name: "Champion", bedingung: "Saison-Pokal gewonnen", frei: (e) => e.pokale > 0, stil: "linear-gradient(135deg,#fef08a,#facc15,#a16207,#fef08a)" },
];

export const FARBEN: { wert: string; name: string; bedingung: string; frei: (e: Erreicht) => boolean }[] = [
  { wert: "#6366f1", name: "Indigo", bedingung: "von Anfang an", frei: () => true },
  { wert: "#f97316", name: "Orange", bedingung: "von Anfang an", frei: () => true },
  { wert: "#10b981", name: "Smaragd", bedingung: "von Anfang an", frei: () => true },
  { wert: "#ec4899", name: "Pink", bedingung: "Level 3", frei: (e) => e.level >= 3 },
  { wert: "#0ea5e9", name: "Himmel", bedingung: "Level 4", frei: (e) => e.level >= 4 },
  { wert: "#ef4444", name: "Rot", bedingung: "Level 6", frei: (e) => e.level >= 6 },
  { wert: "#8b5cf6", name: "Violett", bedingung: "Level 8", frei: (e) => e.level >= 8 },
  { wert: "#111827", name: "Schwarz", bedingung: "Level 12", frei: (e) => e.level >= 12 },
  { wert: "#ca8a04", name: "Gold", bedingung: "Level 15", frei: (e) => e.level >= 15 },
];

const shopListe = (e: Erreicht, kat: string): Freischaltung[] =>
  ARTIKEL.filter((x) => x.kategorie === kat).map((x) => ({ id: x.id, wert: x.wert ?? x.id, name: x.name, bedingung: x.exklusiv ? "nur aus der Tagesbox 🎁" : x.meilenstein ? `Meilenstein: Level ${x.meilenstein}` : x.expedition ? `Team-Expedition: Etappe ${x.expedition}` : `Shop: ${x.preis} Münzen${x.saison ? ` (nur ${x.saison.name})` : ""}`, frei: !!e.gekauft?.includes(x.id) || (!!x.meilenstein && e.level >= x.meilenstein) }));

export function freischaltungen(e: Erreicht) {
  const titel: Freischaltung[] = [
    ...TITEL.map((t) => ({ id: `level-${t.ab}`, wert: `${t.emoji} ${t.titel}`, name: `${t.emoji} ${t.titel}`, bedingung: `Level ${t.ab}`, frei: e.level >= t.ab })),
    ...e.abzeichen
      .filter((a) => a.stufe > 0)
      .map((a) => ({ id: `abz-${a.id}`, wert: `${a.emoji} ${stufenName(a.titel, a.stufe)}`, name: `${a.emoji} ${stufenName(a.titel, a.stufe)}`, bedingung: "Abzeichen", frei: true })),
    ...shopListe(e, "titel"),
  ];
  return {
    emojis: EMOJIS.map(([wert, bedingung, f]) => ({ id: wert, wert, name: wert, bedingung, frei: f(e) })),
    rahmen: [...RAHMEN.map((r) => ({ id: r.id, wert: r.id, name: r.name, bedingung: r.bedingung, frei: r.frei(e) })), ...shopListe(e, "rahmen").map((x) => ({ ...x, wert: x.id }))],
    farben: FARBEN.map((f) => ({ id: f.wert, wert: f.wert, name: f.name, bedingung: f.bedingung, frei: f.frei(e) })),
    titel,
    hintergruende: shopListe(e, "hintergrund").map((x) => ({ ...x, wert: x.id })),
    animationen: shopListe(e, "animation").map((x) => ({ ...x, wert: x.id })),
    namensfarben: shopListe(e, "namensfarbe").map((x) => ({ ...x, wert: x.id })),
    themes: shopListe(e, "theme").map((x) => ({ ...x, wert: x.id })),
  };
}

/** Nur freigeschaltete Werte übernehmen (z. B. nach dem Speichern oder wenn eine Stufe verloren ging) */
export function profilBereinigen(p: Profil, e: Erreicht): Profil {
  const f = freischaltungen(e);
  const ok = (liste: Freischaltung[], w?: string | null) => (w && liste.some((x) => x.wert === w && x.frei) ? w : null);
  return {
    emoji: ok(f.emojis, p.emoji),
    rahmen: ok(f.rahmen, p.rahmen),
    farbe: ok(f.farben, p.farbe),
    titel: ok(f.titel, p.titel),
    hintergrund: ok(f.hintergruende, p.hintergrund),
    animation: ok(f.animationen, p.animation),
    namensfarbe: ok(f.namensfarben, p.namensfarbe),
    theme: ok(f.themes, p.theme),
  };
}

/** CSS eines Rahmens (freischaltbar oder aus dem Shop) */
export const rahmenStil = (id?: string | null) => (id ? (RAHMEN.find((r) => r.id === id)?.stil ?? ARTIKEL.find((a) => a.id === id && a.kategorie === "rahmen")?.wert ?? null) : null);
/** Shop-Wert (CSS-Verlauf, Klasse, Theme-Name) eines Artikels */
export const shopWert = (id?: string | null) => (id ? (ARTIKEL.find((a) => a.id === id)?.wert ?? null) : null);

// ---------- Anstupsen ----------

export const STUPSER: Record<string, { emoji: string; text: string }> = {
  lernen: { emoji: "👋", text: "Komm lernen!" },
  duell: { emoji: "⚔️", text: "Lust auf ein Quizduell?" },
  quiz: { emoji: "🧩", text: "Spiel das Tages-Quiz!" },
  boss: { emoji: "🐉", text: "Hilf mir gegen den Boss!" },
  serie: { emoji: "🔥", text: "Deine Serie wartet!" },
  lob: { emoji: "👏", text: "Stark gelernt!" },
};

