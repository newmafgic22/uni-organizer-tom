// Gemeinsam lernen: Rangliste, Abzeichen und Vergleich je Fach. Reine Funktionen (getestet in tests/gruppe.test.ts).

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

export type Abzeichen = { id: string; emoji: string; titel: string; text: string; hat: boolean };

export type Platz = {
  mitglied: Mitglied;
  xpWoche: number;
  xpGesamt: number;
  fragenWoche: number;
  fragenGesamt: number;
  /** Trefferquote der Woche in % (teilweise = halb), null ohne Antworten */
  quoteWoche: number | null;
  lernzeitWoche: number;
  serie: number;
  besterTag: number;
  siege: number;
  /** XP je Tag Mo–So der aktuellen Woche */
  woche: number[];
  abzeichen: Abzeichen[];
};

/** Tage in Folge mit mind. SERIE_MIN Fragen; heute zählt mit, sobald erreicht (sonst endet die Serie gestern) */
export function lernSerie(fragenProTag: Map<string, number>, heute: string) {
  let n = 0;
  let tag = (fragenProTag.get(heute) ?? 0) >= SERIE_MIN ? heute : plusTage(heute, -1);
  while ((fragenProTag.get(tag) ?? 0) >= SERIE_MIN) {
    n++;
    tag = plusTage(tag, -1);
  }
  return n;
}

export function rangliste(
  mitglieder: Mitglied[],
  tage: TagZeile[],
  zeiten: ZeitZeile[],
  siege: Map<string, number>,
  heute: string,
  montag: string,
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
    const fragenWoche = woche.reduce((s, t) => s + fragenVon(t), 0);
    const punkteWoche = woche.reduce((s, t) => s + t.richtig + t.teilweise / 2, 0);
    const fragenGesamt = meine.reduce((s, t) => s + fragenVon(t), 0);
    const quoteWoche = fragenWoche ? Math.round((punkteWoche / fragenWoche) * 100) : null;
    const serie = lernSerie(proTag, heute);
    const besterTag = Math.max(0, ...proTag.values());
    const s = siege.get(m.id) ?? 0;
    const abzeichen: Abzeichen[] = [
      { id: "start", emoji: "🌱", titel: "Losgelegt", text: "Erste 50 Fragen beantwortet", hat: fragenGesamt >= 50 },
      { id: "tausend", emoji: "📚", titel: "Bücherwurm", text: "1.000 Fragen beantwortet", hat: fragenGesamt >= 1000 },
      { id: "marathon", emoji: "💯", titel: "Marathon", text: "100 Fragen an einem Tag", hat: besterTag >= 100 },
      { id: "serie", emoji: "🔥", titel: "Dranbleiber", text: `7 Tage am Stück mind. ${SERIE_MIN} Fragen`, hat: serie >= 7 },
      { id: "treffer", emoji: "🎯", titel: "Scharfschütze", text: "Diese Woche ≥ 80 % Treffer (mind. 50 Fragen)", hat: fragenWoche >= 50 && (quoteWoche ?? 0) >= 80 },
      { id: "duell", emoji: "⚔️", titel: "Duellant", text: "Erstes Quizduell gewonnen", hat: s >= 1 },
      { id: "koenig", emoji: "👑", titel: "Quizkönig", text: "5 Quizduelle gewonnen", hat: s >= 5 },
    ];
    return {
      mitglied: m,
      xpWoche: woche.reduce((s2, t) => s2 + xpVon(t), 0),
      xpGesamt: meine.reduce((s2, t) => s2 + xpVon(t), 0),
      fragenWoche,
      fragenGesamt,
      quoteWoche,
      lernzeitWoche: zeiten.filter((z) => z.user_id === m.id && z.tag >= montag).reduce((s2, z) => s2 + z.sekunden, 0),
      serie,
      besterTag,
      siege: s,
      woche: wochenTage.map((t) => xpTag.get(t) ?? 0),
      abzeichen,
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
