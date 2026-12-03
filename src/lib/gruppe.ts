// Gemeinsam lernen: Rangliste, Abzeichen und Vergleich je Fach. Reine Funktionen (getestet in tests/gruppe.test.ts).
import { stufenAbzeichen, type StufenAbzeichen, type Werte } from "./spiel.ts";

export type Mitglied = { id: string; name: string; ich: boolean; besitzer: boolean; zuletzt: string | null };
export type TagZeile = { user_id: string; tag: string; course_id: string; richtig: number; teilweise: number; falsch: number };
export type ZeitZeile = { user_id: string; tag: string; course_id: string; sekunden: number };
export type Letzte = { user_id: string; thema_id: string; art: string; nr: number; bewertung: string; created_at: string };

/** XP: Fleiß zählt mit (auch "nicht gewusst" bringt etwas), Wissen zählt mehr */
export const XP = { richtig: 10, teilweise: 5, falsch: 2 } as const;
/** Ab so vielen Fragen an einem Tag zählt der Tag für die Lern-Serie */
export const SERIE_MIN = 10;

const xpVon = (z: Pick<TagZeile, "richtig" | "teilweise" | "falsch">) => z.richtig * XP.richtig + z.teilweise * XP.teilweise + z.falsch * XP.falsch;
const fragenVon = (z: Pick<TagZeile, "richtig" | "teilweise" | "falsch">) => z.richtig + z.teilweise + z.falsch;

function plusTage(key: string, n: number) {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Anzeigename: Vorname, sonst "Tom" für den Besitzer, sonst Teil der E-Mail */
export function anzeigeName(m: { vorname: string | null; email: string | null; besitzer: boolean }) {
  if (m.vorname?.trim()) return m.vorname.trim();
  if (m.besitzer) return "Tom";
  const teil = (m.email ?? "").split("@")[0].split(/[._-]/)[0];
  return teil ? teil[0].toUpperCase() + teil.slice(1) : "Mitglied";
}

/** Zusatzwerte je Person für Abzeichen (aus Duellen, Uhrzeiten, Fächern, Lernzeit, Tages-Quiz, Challenges, Bossen) */
export type Extras = {
  /** Antworten zwischen 0 und 5 Uhr */
  nacht: number;
  /** Antworten zwischen 5 und 8 Uhr */
  frueh: number;
  /** Duelle mit allen Fragen gewusst */
  perfekt: number;
  /** MC im Duell in unter 3 Sekunden gewusst */
  blitz: number;
  /** gespielte Duelle */
  duelle: number;
  /** höchster Anteil sitzender Fragen in einem Fach (%) */
  bestesFach: number;
  /** meiste Lernzeit an einem Tag (Sekunden) */
  lernzeitBesterTag: number;
  /** Tages-Quiz mit 3 von 3 */
  quizPerfekt: number;
  /** geschaffte Wochen-Challenges */
  challenges: number;
  /** zerschlagene Boss-Herzen */
  bossHerzen: number;
  /** Tage mit Serien-Schutz (zählen für die Serie) */
  schutz?: string[];
};
export const KEINE_EXTRAS: Extras = { nacht: 0, frueh: 0, perfekt: 0, blitz: 0, duelle: 0, bestesFach: 0, lernzeitBesterTag: 0, quizPerfekt: 0, challenges: 0, bossHerzen: 0 };

/** Bonus-XP (Challenges, Tages-Quiz, Boss-Herzen) mit Tag, damit sie in Woche, Saison und Level zählen */
export type Bonus = { tag: string; xp: number; grund: string };

export type Platz = {
  mitglied: Mitglied;
  /** XP dieser Woche inkl. Bonus */
  xpWoche: number;
  bonusWoche: number;
  /** XP insgesamt inkl. Bonus (= Level) */
  xpGesamt: number;
  fragenWoche: number;
  fragenGesamt: number;
  /** Trefferquote der Woche in % (teilweise = halb), null ohne Antworten */
  quoteWoche: number | null;
  /** Trefferquote insgesamt */
  quoteGesamt: number | null;
  lernzeitWoche: number;
  lernzeitGesamt: number;
  serie: number;
  besteSerie: number;
  besterTag: number;
  siege: number;
  /** XP je Tag Mo–So der aktuellen Woche */
  woche: number[];
  /** XP je Tag (alle Tage, inkl. Bonus) */
  xpProTag: Map<string, number>;
  abzeichen: StufenAbzeichen[];
  werte: Werte;
};

/** Tage in Folge mit mind. SERIE_MIN Fragen; heute zählt mit, sobald erreicht (sonst endet die Serie gestern) */
export function lernSerie(fragenProTag: Map<string, number>, heute: string, schutz: Set<string> = new Set()) {
  let n = 0;
  const zaehlt = (t: string) => (fragenProTag.get(t) ?? 0) >= SERIE_MIN || schutz.has(t);
  let tag = zaehlt(heute) ? heute : plusTage(heute, -1);
  while (zaehlt(tag)) {
    n++;
    tag = plusTage(tag, -1);
  }
  return n;
}

/** Längste Serie überhaupt */
export function besteSerie(fragenProTag: Map<string, number>, schutz: Set<string> = new Set()) {
  const tage = [...new Set([...[...fragenProTag].filter(([, n]) => n >= SERIE_MIN).map(([t]) => t), ...schutz])].sort();
  let best = 0;
  let lauf = 0;
  let vorher = "";
  for (const t of tage) {
    lauf = vorher && plusTage(vorher, 1) === t ? lauf + 1 : 1;
    best = Math.max(best, lauf);
    vorher = t;
  }
  return best;
}

const montagVon = (tag: string) => plusTage(tag, -((new Date(`${tag}T12:00:00Z`).getUTCDay() + 6) % 7));

export function rangliste(
  mitglieder: Mitglied[],
  tage: TagZeile[],
  zeiten: ZeitZeile[],
  siege: Map<string, number>,
  heute: string,
  montag: string,
  extras: Map<string, Extras> = new Map(),
  bonus: Map<string, Bonus[]> = new Map(),
): Platz[] {
  const wochenTage = Array.from({ length: 7 }, (_, i) => plusTage(montag, i));
  return mitglieder.map((m) => {
    const meine = tage.filter((t) => t.user_id === m.id);
    const woche = meine.filter((t) => t.tag >= montag);
    const proTag = new Map<string, number>();
    const xpTag = new Map<string, number>();
    for (const t of meine) {
      proTag.set(t.tag, (proTag.get(t.tag) ?? 0) + fragenVon(t));
      xpTag.set(t.tag, (xpTag.get(t.tag) ?? 0) + xpVon(t));
    }
    const meinBonus = bonus.get(m.id) ?? [];
    for (const b of meinBonus) xpTag.set(b.tag, (xpTag.get(b.tag) ?? 0) + b.xp);
    const fragenWoche = woche.reduce((s, t) => s + fragenVon(t), 0);
    const punkteWoche = woche.reduce((s, t) => s + t.richtig + t.teilweise / 2, 0);
    const fragenGesamt = meine.reduce((s, t) => s + fragenVon(t), 0);
    const punkteGesamt = meine.reduce((s, t) => s + t.richtig + t.teilweise / 2, 0);
    const quoteWoche = fragenWoche ? Math.round((punkteWoche / fragenWoche) * 100) : null;
    const schutz = new Set(extras.get(m.id)?.schutz ?? []);
    const serie = lernSerie(proTag, heute, schutz);
    const besterTag = Math.max(0, ...proTag.values());
    const s = siege.get(m.id) ?? 0;
    // je Woche (Montag bis Sonntag): Fragen, Treffer, Fächer
    const wochen = new Map<string, { fragen: number; punkte: number; faecher: Map<string, number> }>();
    for (const t of meine) {
      const mo = montagVon(t.tag);
      const w = wochen.get(mo) ?? { fragen: 0, punkte: 0, faecher: new Map() };
      w.fragen += fragenVon(t);
      w.punkte += t.richtig + t.teilweise / 2;
      w.faecher.set(t.course_id, (w.faecher.get(t.course_id) ?? 0) + fragenVon(t));
      wochen.set(mo, w);
    }
    const e = extras.get(m.id) ?? KEINE_EXTRAS;
    const werte: Werte = {
      fragenGesamt,
      besterTag,
      besteWoche: Math.max(0, ...[...wochen.values()].map((w) => w.fragen)),
      lernzeitBesterTagMin: Math.floor(e.lernzeitBesterTag / 60),
      besteSerie: besteSerie(proTag, schutz),
      nacht: e.nacht,
      frueh: e.frueh,
      scharfWochen: [...wochen.values()].filter((w) => w.fragen >= 50 && (w.punkte / w.fragen) * 100 >= 80).length,
      faecherWoche: Math.max(0, ...[...wochen.values()].map((w) => [...w.faecher.values()].filter((x) => x >= 10).length)),
      bestesFach: e.bestesFach,
      duelle: e.duelle,
      siege: s,
      perfekt: e.perfekt,
      blitz: e.blitz,
      quizPerfekt: e.quizPerfekt,
      challenges: e.challenges,
      bossHerzen: e.bossHerzen,
    };
    const bonusWoche = meinBonus.filter((b) => b.tag >= montag).reduce((x, b) => x + b.xp, 0);
    const meineZeiten = zeiten.filter((z) => z.user_id === m.id);
    return {
      mitglied: m,
      xpWoche: woche.reduce((s2, t) => s2 + xpVon(t), 0) + bonusWoche,
      bonusWoche,
      xpGesamt: meine.reduce((s2, t) => s2 + xpVon(t), 0) + meinBonus.reduce((x, b) => x + b.xp, 0),
      fragenWoche,
      fragenGesamt,
      quoteWoche,
      quoteGesamt: fragenGesamt ? Math.round((punkteGesamt / fragenGesamt) * 100) : null,
      lernzeitWoche: meineZeiten.filter((z) => z.tag >= montag).reduce((s2, z) => s2 + z.sekunden, 0),
      lernzeitGesamt: meineZeiten.reduce((s2, z) => s2 + z.sekunden, 0),
      serie,
      besteSerie: werte.besteSerie,
      besterTag,
      siege: s,
      woche: wochenTage.map((t) => xpTag.get(t) ?? 0),
      xpProTag: xpTag,
      abzeichen: stufenAbzeichen(werte),
      werte,
    };
  });
}

/** Wer führt in einer Kategorie? (mehrere bei Gleichstand, niemand bei 0) */
export function fuehrend(plaetze: Platz[], wert: (p: Platz) => number) {
  const max = Math.max(0, ...plaetze.map(wert));
  return max > 0 ? new Set(plaetze.filter((p) => wert(p) === max).map((p) => p.mitglied.id)) : new Set<string>();
}

const schluessel = (thema: string, art: string, nr: number) => `${thema}|${art}|${nr}`;

/** Letzte Bewertung je Person und Frage als Map: user → (thema|art|nr → bewertung) */
export function letzteNachPerson(letzte: Letzte[]) {
  const m = new Map<string, Map<string, string>>();
  for (const l of letzte) {
    if (!m.has(l.user_id)) m.set(l.user_id, new Map());
    m.get(l.user_id)!.set(schluessel(l.thema_id, l.art, l.nr), l.bewertung);
  }
  return m;
}

/** Anteil sitzender Katalogfragen (zuletzt gewusst) je Kurs und Person, in % */
export function sitztProKurs(themen: { id: string; course_id: string; anzahl: number }[], letzte: Letzte[], personen: string[]) {
  const nach = letzteNachPerson(letzte);
  const kurse = new Map<string, { gesamt: number; sitzt: Map<string, number> }>();
  for (const t of themen) {
    const k = kurse.get(t.course_id) ?? { gesamt: 0, sitzt: new Map() };
    k.gesamt += t.anzahl;
    for (const p of personen) {
      let n = 0;
      for (let nr = 0; nr < t.anzahl; nr++) if (nach.get(p)?.get(schluessel(t.id, "katalog", nr)) === "richtig") n++;
      k.sitzt.set(p, (k.sitzt.get(p) ?? 0) + n);
    }
    kurse.set(t.course_id, k);
  }
  return kurse;
}

/** Katalogfragen, die "von" zuletzt gewusst hat und "fuer" nicht (nicht gewusst, teilweise oder noch nie) */
export function staerkenVon(letzte: Letzte[], von: string, fuer: string) {
  const nach = letzteNachPerson(letzte);
  const a = nach.get(von) ?? new Map();
  const b = nach.get(fuer) ?? new Map();
  const out: { thema_id: string; nr: number }[] = [];
  for (const [k, bew] of a) {
    const [thema, art, nr] = k.split("|");
    if (art !== "katalog" || bew !== "richtig" || b.get(k) === "richtig") continue;
    out.push({ thema_id: thema, nr: Number(nr) });
  }
  return out;
}

/** "gerade eben", "vor 12 Min.", "vor 3 Std.", "gestern", "vor 4 Tagen" */
export function zuletztText(iso: string | null, jetzt = Date.now()) {
  if (!iso) return "noch nie gelernt";
  const min = Math.round((jetzt - Date.parse(iso)) / 60000);
  if (min < 2) return "gerade eben";
  if (min < 60) return `vor ${min} Min.`;
  const std = Math.round(min / 60);
  if (std < 24) return `vor ${std} Std.`;
  const tage = Math.round(std / 24);
  return tage === 1 ? "gestern" : `vor ${tage} Tagen`;
}

/** Lernt gerade (letzte Antwort vor höchstens 10 Minuten) */
export const lerntGerade = (iso: string | null, jetzt = Date.now()) => !!iso && jetzt - Date.parse(iso) < 10 * 60000;
