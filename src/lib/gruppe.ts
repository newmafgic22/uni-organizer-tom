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

export type Abzeichen = { id: string; emoji: string; titel: string; text: string; hat: boolean; /** z. B. "32/100" */ stand?: string };

/** Zusatzwerte je Person für Abzeichen (aus Duellen, Uhrzeiten, Fächern, Lernzeit) */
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
};
export const KEINE_EXTRAS: Extras = { nacht: 0, frueh: 0, perfekt: 0, blitz: 0, duelle: 0, bestesFach: 0, lernzeitBesterTag: 0 };

const stand = (ist: number, ziel: number) => `${Math.min(ist, ziel).toLocaleString("de-DE")}/${ziel.toLocaleString("de-DE")}`;

/** Alle Abzeichen mit Fortschritt */
export function abzeichenVon(p: {
  fragenGesamt: number;
  besterTag: number;
  serie: number;
  fragenWoche: number;
  quoteWoche: number | null;
  siege: number;
  besteWoche: number;
  faecherWoche: number;
  faecherGesamt: number;
  e: Extras;
}): Abzeichen[] {
  const { e } = p;
  const a = (id: string, emoji: string, titel: string, text: string, ist: number, ziel: number, zeigeStand = true): Abzeichen => ({
    id,
    emoji,
    titel,
    text,
    hat: ist >= ziel,
    stand: zeigeStand && ist < ziel ? stand(ist, ziel) : undefined,
  });
  return [
    // Fleiß
    a("start", "🌱", "Losgelegt", "Erste 50 Fragen beantwortet", p.fragenGesamt, 50),
    a("tausend", "📚", "Bücherwurm", "1.000 Fragen beantwortet", p.fragenGesamt, 1000),
    a("lexikon", "🧠", "Wandelndes Lexikon", "5.000 Fragen beantwortet", p.fragenGesamt, 5000),
    a("marathon", "💯", "Marathon", "100 Fragen an einem Tag", p.besterTag, 100),
    a("ultra", "🏃", "Ultramarathon", "250 Fragen an einem Tag", p.besterTag, 250),
    a("woche", "🗓️", "Wochenkrieger", "500 Fragen in einer Woche", p.besteWoche, 500),
    a("sitzfleisch", "🪑", "Sitzfleisch", "2 Stunden Lernzeit an einem Tag", Math.floor(e.lernzeitBesterTag / 60), 120),
    // Dranbleiben
    a("serie", "🔥", "Dranbleiber", `7 Tage am Stück mind. ${SERIE_MIN} Fragen`, p.serie, 7),
    a("serie14", "☄️", "Nicht zu stoppen", `14 Tage am Stück mind. ${SERIE_MIN} Fragen`, p.serie, 14),
    a("nacht", "🦉", "Nachteule", "50 Fragen zwischen Mitternacht und 5 Uhr", e.nacht, 50),
    a("frueh", "🐦", "Frühaufsteher", "50 Fragen zwischen 5 und 8 Uhr", e.frueh, 50),
    // Können
    a("treffer", "🎯", "Scharfschütze", "Diese Woche ≥ 80 % Treffer (mind. 50 Fragen)", p.fragenWoche >= 50 && (p.quoteWoche ?? 0) >= 80 ? 1 : 0, 1, false),
    a("allrounder", "🧭", "Allrounder", "In einer Woche in 5 verschiedenen Fächern geübt", p.faecherWoche, 5),
    a("rundreise", "🌍", "Rundreise", "In 6 Fächern jeweils geübt", p.faecherGesamt, 6),
    a("fach50", "🥉", "Fach-Kenner", "In einem Fach sitzt die Hälfte der Fragen", e.bestesFach, 50),
    a("fach80", "🎓", "Fach-Profi", "In einem Fach sitzen 80 % der Fragen", e.bestesFach, 80),
    // Duelle
    a("duell1", "🤺", "Herausforderer", "Erstes Quizduell gespielt", e.duelle, 1),
    a("duell", "⚔️", "Duellant", "Erstes Quizduell gewonnen", p.siege, 1),
    a("koenig", "👑", "Quizkönig", "10 Quizduelle gewonnen", p.siege, 10),
    a("perfekt", "💎", "Lupenrein", "Ein Quizduell mit allen Fragen gewusst", e.perfekt, 1),
    a("blitz", "⚡", "Blitzmerker", "10× Multiple Choice im Duell in unter 3 Sekunden gewusst", e.blitz, 10),
  ];
}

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
  extras: Map<string, Extras> = new Map(),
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
    // beste Woche (Montag bis Sonntag) und Fächer
    const wochen = new Map<string, number>();
    for (const t of meine) {
      const d = new Date(`${t.tag}T12:00:00Z`);
      const mo = plusTage(t.tag, -((d.getUTCDay() + 6) % 7));
      wochen.set(mo, (wochen.get(mo) ?? 0) + fragenVon(t));
    }
    const faecher = (l: TagZeile[]) => {
      const n = new Map<string, number>();
      for (const t of l) n.set(t.course_id, (n.get(t.course_id) ?? 0) + fragenVon(t));
      return [...n.values()].filter((x) => x >= 10).length;
    };
    const abzeichen = abzeichenVon({
      fragenGesamt,
      besterTag,
      serie,
      fragenWoche,
      quoteWoche,
      siege: s,
      besteWoche: Math.max(0, ...wochen.values()),
      faecherWoche: faecher(woche),
      faecherGesamt: faecher(meine),
      e: extras.get(m.id) ?? KEINE_EXTRAS,
    });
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
