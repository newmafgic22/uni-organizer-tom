// Karteikarten: reine Funktionen (ohne Datenbank), damit sie testbar sind.
// Lernkartei nach dem Leitner-Prinzip wie beim Wiederholen: nicht gewusst → heute nochmal, gewusst → 1, 3, 7, 14, 30 Tage
// (je öfter in Folge gewusst). Vor der Klausur höchstens die Hälfte der Restzeit warten.

export type Quelle = "begriff" | "ki" | "eigen";
export const QUELLEN: { id: Quelle; name: string; emoji: string }[] = [
  { id: "begriff", name: "Fachbegriffe", emoji: "📖" },
  { id: "ki", name: "KI-Karten", emoji: "✨" },
  { id: "eigen", name: "Eigene", emoji: "✍️" },
];

/** Eine Karte, wie sie zum Lernen gebraucht wird (vorne/hinten als Markdown) */
export type KarteiKarte = {
  schluessel: string;
  quelle: Quelle;
  courseId: string | null;
  /** Fächer (Fach-ids aus der Gliederung), in denen die Karte vorkommt */
  faecher: string[];
  vorne: string;
  hinten: string;
  /** kleine Zeile über der Karte, z. B. Themen-Titel oder „von Fynn“ */
  info?: string;
  /** Link zum Nachlesen (Begriffsseite, Thema) */
  link?: string;
  /** Klausurtermin (ms) für die Reihenfolge, Infinity = unbekannt */
  klausur: number;
};

export type KartenAntwort = { schluessel: string; bewertung: string; created_at: string };
export type KartenStatus = { schluessel: string; neu: boolean; faellig: boolean; faellig_am: number; fach: number; klausur: number };

const TAG = 86_400_000;
export const KARTEI_ABSTAENDE = [1, 3, 7, 14, 30];
/** Anzahl Fächer der Lernkartei (Fach 1 = gerade nicht gewusst, Fach 6 = sitzt dauerhaft) */
export const FAECHER = KARTEI_ABSTAENDE.length + 1;

export const schluesselBegriff = (slug: string) => `begriff:${slug}`;
export const schluesselKi = (themaId: string, nr: number) => `ki:${themaId}:${nr}`;
export const schluesselEigen = (id: string) => `eigen:${id}`;

function startTag(ms: number) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Stand jeder Karte aus den bisherigen Antworten */
export function kartenStatus(karten: Pick<KarteiKarte, "schluessel" | "klausur">[], antworten: KartenAntwort[], jetzt = Date.now()): KartenStatus[] {
  const nach = new Map<string, KartenAntwort[]>();
  for (const a of antworten) {
    if (!nach.has(a.schluessel)) nach.set(a.schluessel, []);
    nach.get(a.schluessel)!.push(a);
  }
  const heuteEnde = startTag(jetzt) + TAG - 1;
  return karten.map((k) => {
    const liste = (nach.get(k.schluessel) ?? []).slice().sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
    if (!liste.length) return { schluessel: k.schluessel, neu: true, faellig: false, faellig_am: Infinity, fach: 0, klausur: k.klausur };
    const letzte = liste[liste.length - 1];
    const zeit = Date.parse(letzte.created_at);
    let serie = 0;
    for (let i = liste.length - 1; i >= 0 && liste[i].bewertung === "richtig"; i--) serie++;
    let tage = letzte.bewertung === "falsch" ? 0 : letzte.bewertung === "teilweise" ? 1 : KARTEI_ABSTAENDE[Math.min(serie - 1, KARTEI_ABSTAENDE.length - 1)];
    if (Number.isFinite(k.klausur) && k.klausur > zeit) tage = Math.min(tage, Math.max(1, Math.floor((k.klausur - zeit) / TAG / 2)));
    const faellig_am = tage === 0 ? zeit : startTag(zeit) + tage * TAG;
    return { schluessel: k.schluessel, neu: false, faellig: faellig_am <= heuteEnde, faellig_am, fach: Math.min(serie + 1, FAECHER), klausur: k.klausur };
  });
}

export type Modus = "faellig" | "neu" | "alle";

/**
 * Reihenfolge für eine Runde.
 * faellig: fällige Karten (nächste Klausur zuerst), danach neue bis max.
 * neu: nur noch nie gelernte. alle: alles gemischt (zum Durchgehen vor der Klausur).
 */
export function stapel(status: KartenStatus[], modus: Modus, max = 30, mischen: (n: number) => number = Math.random): string[] {
  const misch = <T,>(l: T[]) => {
    const a = l.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(mischen(i + 1) * (i + 1)) % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  if (modus === "alle") return misch(status).slice(0, max).map((s) => s.schluessel);
  const neu = status.filter((s) => s.neu).sort((a, b) => a.klausur - b.klausur);
  if (modus === "neu") return neu.slice(0, max).map((s) => s.schluessel);
  const faellig = status.filter((s) => s.faellig).sort((a, b) => a.klausur - b.klausur || a.faellig_am - b.faellig_am);
  return [...faellig, ...neu].slice(0, max).map((s) => s.schluessel);
}

/** Wie viele Karten in welchem Fach der Lernkartei liegen (Index 0 = neu, 1..FAECHER) */
export function kartei(status: KartenStatus[]) {
  const out = Array.from({ length: FAECHER + 1 }, () => 0);
  for (const s of status) out[s.neu ? 0 : s.fach]++;
  return out;
}

/** Was der Lernlauf liefert: [{vorne, hinten}] prüfen und säubern */
export function pruefeKiKarten(roh: unknown): { vorne: string; hinten: string }[] {
  if (!Array.isArray(roh)) throw new Error("karten.json ist keine Liste");
  const out: { vorne: string; hinten: string }[] = [];
  const gesehen = new Set<string>();
  for (const r of roh) {
    if (!r || typeof r !== "object") continue;
    const vorne = typeof (r as { vorne?: unknown }).vorne === "string" ? (r as { vorne: string }).vorne.trim() : "";
    const hinten = typeof (r as { hinten?: unknown }).hinten === "string" ? (r as { hinten: string }).hinten.trim() : "";
    if (!vorne || !hinten || vorne.length > 600 || hinten.length > 1500) continue;
    const k = vorne.toLowerCase();
    if (gesehen.has(k)) continue;
    gesehen.add(k);
    out.push({ vorne, hinten });
  }
  if (!out.length) throw new Error("keine gültigen Karten");
  return out.slice(0, 40);
}

/** Eigene Karte: Eingaben prüfen */
export function pruefeEigene(vorne: unknown, hinten: unknown) {
  const v = typeof vorne === "string" ? vorne.trim() : "";
  const h = typeof hinten === "string" ? hinten.trim() : "";
  if (!v || !h) return { fehler: "Vorder- und Rückseite ausfüllen." } as const;
  if (v.length > 2000 || h.length > 4000) return { fehler: "Zu lang (vorne max. 2000, hinten max. 4000 Zeichen)." } as const;
  return { vorne: v, hinten: h } as const;
}
