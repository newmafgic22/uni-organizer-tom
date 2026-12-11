import type { Termin } from "@/lib/ical";

export type Option = { text: string; richtig: boolean; erklaerung?: string };
export type KatalogFrage = {
  frage: string;
  antwort: string;
  afb: 1 | 2 | 3;
  optionen?: Option[];
  /** Überschrift der Zusammenfassung, wo das erklärt wird */
  abschnitt?: string;
  /** Rechenweg in Schritten und ein Tipp */
  schritte?: string[];
  tipp?: string;
  /** Altklausur: Herkunft ("2019 T1, Aufgabe 4") und passende Vorlesung */
  quelle?: string;
  vorlesung?: string;
  stelle_thema?: string;
  /** Grafik zur Antwort/Lösung (vom Grafik-Lauf, siehe src/lib/grafik.ts) */
  grafik?: unknown;
};
export type Aufgabe = { aufgabe: string; loesung: string; afb: 1 | 2 | 3; schritte?: string[]; tipp?: string; abschnitt?: string; grafik?: unknown };

/** Übungsaufgabe als Karte: Rechenweg Schritt für Schritt (vom Lernlauf, sonst die Lösung absatzweise) */
export function aufgabeAlsKarte(a: Aufgabe, nr: number) {
  let schritte = a.schritte?.filter((x) => typeof x === "string" && x.trim());
  let antwort = a.loesung;
  if (!schritte?.length) {
    const teile = a.loesung.split(/\n\s*\n|\n(?=\s*(?:\d+[.)]|[a-e]\)|Schritt|\(\w\)))/).map((x) => x.trim()).filter(Boolean);
    schritte = teile.length >= 3 && teile.length <= 10 ? teile : undefined;
    if (schritte) antwort = "";
  }
  return {
    frage: a.aufgabe,
    antwort,
    afb: a.afb,
    schritte: schritte,
    tipp: a.tipp,
    abschnitt: a.abschnitt,
    grafik: a.grafik,
    nr,
    art: "aufgabe" as const,
  };
}

export const STATUS_TEXT: Record<string, string> = {
  wartet: "in der Warteschlange",
  laeuft: "wird gerade erstellt",
  fertig: "fertig",
  fehler: "Fehler",
};

function woerter(s: string) {
  return s
    .toLowerCase()
    .replace(/\[[^\]]*\]|\([^)]*\)/g, " ")
    .replace(/[^a-zäöüß0-9 ]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !["der", "die", "das", "und", "für", "von", "vl", "hws", "fss", "klausur"].includes(w));
}

/** Findet die nächste Klausur, deren Titel zum Kursnamen passt (mind. 2/3 der Kurs-Wörter). */
export function klausurFuer(kursname: string, klausuren: Termin[]): Termin | undefined {
  const kw = woerter(kursname);
  if (!kw.length) return undefined;
  return klausuren.find((k) => {
    const tw = new Set(woerter(k.titel));
    const treffer = kw.filter((w) => tw.has(w)).length;
    return treffer >= Math.ceil((kw.length * 2) / 3);
  });
}

/** Liest Claude-Ausgaben tolerant ein und prüft die Struktur. */
export function pruefeListe<T extends { afb: number }>(x: unknown, felder: string[]): T[] {
  if (!Array.isArray(x)) throw new Error("keine Liste");
  return x
    .filter((e) => e && typeof e === "object" && felder.every((f) => typeof (e as Record<string, unknown>)[f] === "string"))
    .map((e) => {
      const afb = Number((e as Record<string, unknown>).afb);
      const r = e as Record<string, unknown>;
      const optionen = pruefeOptionen(r.optionen);
      const schritte = Array.isArray(r.schritte) ? r.schritte.filter((x) => typeof x === "string" && x.trim()) : undefined;
      const text = (k: string) => (typeof r[k] === "string" && (r[k] as string).trim() ? (r[k] as string) : undefined);
      return {
        ...(e as object),
        afb: afb === 2 || afb === 3 ? afb : 1,
        optionen,
        schritte: schritte?.length ? schritte : undefined,
        tipp: text("tipp"),
        abschnitt: text("abschnitt"),
        quelle: text("quelle"),
        vorlesung: text("vorlesung"),
      } as unknown as T;
    });
}

/** Vorlesungsnummer aus dem Dateinamen: "03 Bildungs…" → 3, "GWP_07_HWS…" → 7, "08_Bild…" → 8 */
export function vorlesungsNr(dateiname: string): number | null {
  const m = dateiname.match(/^(?:[A-Za-z]{2,5}_)?(\d{1,2})[ _.-]/);
  return m ? Number(m[1]) : null;
}

const NEBEN = /literatur|^.*_lit_|anhang|\(\d{4}\)|\d{4}\)|zusammenfassung|organisatorisch/i;

/** Ist das die Hauptdatei einer Vorlesung (Folien) und nicht Literatur/Anhang? */
export function istHauptdatei(dateiname: string) {
  return vorlesungsNr(dateiname) !== null && !NEBEN.test(dateiname.replace(/^[^_ ]*[_ ]\d{1,2}[_ ]/, ""));
}

/**
 * Foliensatz, der die Nummer nicht vorn trägt: "GVWL Vorlesung 12.pdf", "GvwlHWS2026Kapitel36…Komplett.pptx".
 * Ergänzungen, Lösungen und Literatur zählen nicht.
 */
export const istFolienDatei = (m: { dateiname: string; hat_text: boolean | null }) =>
  !!m.hat_text &&
  /\.(pdf|pptx)$/i.test(m.dateiname) &&
  /(?:vorlesung|kapitel)[ _-]*\d{1,2}(?!\d)/i.test(m.dateiname) &&
  !/erg(?:ae|ä)nzung|l(?:oe|ö)sung|literatur|\(\d{4}\)|(?:ue|ü)bung|klausur/i.test(m.dateiname);

/** Lernmodule (z. B. CC 303) gelten immer als eigenes Thema. */
export const istLernmodul = (dateiname: string) => /\(Lernmodul\)\.txt$/.test(dateiname);

/**
 * Gehört die Datei x als Handout zu diesem Lernmodul? (QM: Folien zu „Modul 3“ und Aufgaben zu
 * „Woche 3: Übung & Tutorium“ liegen beide im entpackten Archiv „VL3_Handouts“.)
 */
export function handoutPasst(lernmodul: string, x: { ordner: string | null; dateiname: string }) {
  const lm = istLernmodul(lernmodul) ? lernmodul.match(/^(Modul|Woche)\s*0*(\d{1,2})(?!\d)/i) : null;
  if (!lm || !/\.pdf$/i.test(x.dateiname) || !new RegExp(`(?:^|[^a-z])VL[ _-]?0*${lm[2]}(?!\\d)`, "i").test(x.ordner ?? "")) return false;
  const uebung = /(?:ue|ü)bung|tutorium/i.test(x.dateiname);
  return /^woche$/i.test(lm[1]) ? uebung : !uebung;
}

/** Optionen einer MC-Frage prüfen (mind. 2, Texte vorhanden). */
export function pruefeOptionen(x: unknown): Option[] | undefined {
  if (!Array.isArray(x)) return undefined;
  const o = x
    .filter((e) => e && typeof e === "object" && typeof (e as Record<string, unknown>).text === "string")
    .map((e) => {
      const r = e as Record<string, unknown>;
      return { text: String(r.text), richtig: r.richtig === true || r.richtig === "true", erklaerung: typeof r.erklaerung === "string" ? r.erklaerung : undefined };
    });
  return o.length >= 2 ? o : undefined;
}

/** Autor + Jahr aus einem Literatur-Dateinamen: "Fischer2002 Gemeinsame…" → {autor:"Fischer", jahr:"2002"} */
export function autorJahr(dateiname: string): { autor: string; jahr: string } | null {
  const m = dateiname.match(/^(?:\d{4}_)?([A-ZÄÖÜ][a-zäöüß]{2,})[\s_-]*(?:[A-Za-zäöüß&\s_-]{0,25}?)[\s_-]*(?:et\s?al\.?[\s_]*)?((?:19|20)\d{2})/);
  if (m) return { autor: m[1], jahr: m[2] };
  const v = dateiname.match(/^((?:19|20)\d{2})_([A-ZÄÖÜ][a-zäöüß]{2,})/);
  return v ? { autor: v[2], jahr: v[1] } : null;
}

/**
 * Zitiert der Vorlesungstext diese Literatur? (Autor und Jahr kommen nah beieinander vor)
 * Mit `autorEindeutig` reicht der Autor mit irgendeinem Jahr (andere Auflage), wenn es keine zweite Datei des Autors gibt.
 */
export function wirdZitiert(dateiname: string, vorlesung: string, autorEindeutig = false) {
  const a = autorJahr(dateiname);
  if (!a) return false;
  const autor = a.autor.replace(/ue/g, "(?:ue|ü)").replace(/oe/g, "(?:oe|ö)").replace(/ae/g, "(?:ae|ä)").replace(/u(?=c)/, "(?:u|ü)");
  const jahr = autorEindeutig ? "(?:19|20)\\d{2}" : a.jahr;
  return new RegExp(`${autor}[^\\n]{0,60}?${jahr}`, "i").test(vorlesung);
}

/** "02 Bildungspsychologie HWS2026 Auffassungen…" → "02 Auffassungen…", "GWP 07 HWS 2026 CurrBed" → "07 CurrBed" */
export const kurzTitel = (titel: string) =>
  titel
    .replace(/^(\d+)\s+\S+\s+H[WS]{2}\s?20\d\d\s+/i, "$1 ")
    .replace(/^[A-Z]{2,5} (\d+) H[WS]{2}\s?20\d\d /i, "$1 ")
    .replace(/\s*\((?:Update|Stand)[^)]*\)/gi, "") // "(Update 09.09.2026)"
    .replace(/(-?)a?amp;\s*/g, "$1 & ") // kaputtes "&amp;" aus Dateinamen
    .replace(/(^|\+\s*)[A-Z]{3,5}\s+(?=Vorlesung|Übung|Tutorium)/g, "$1") // "GVWL Vorlesung 01" → "Vorlesung 01"
    .replace(/^[A-Z][a-z]{2,4}H[WS]S20\d\d(?=[A-Z])/, "") // "GvwlHws2026Kapitel23…" → "Kapitel23…"
    .replace(/^[A-Z][a-z]{2,4}Hws20\d\d(?=[A-Z])/, "")
    .replace(/([a-zäöüß]{3})([A-ZÄÖÜ][a-zäöüß])/g, "$1 $2") // "AuffassungenLernen" → "Auffassungen Lernen"
    .replace(/([a-zäöüß]{3})(\d)/g, "$1 $2") // "Kapitel23" → "Kapitel 23"
    .replace(/(\d)([A-ZÄÖÜ]{2,}|[A-ZÄÖÜ][a-zäöüß]{2})/g, "$1 $2") // "23VGR" → "23 VGR"
    .replace(/([A-ZÄÖÜ]{2,})([A-ZÄÖÜ][a-zäöüß]{2})/g, "$1 $2") // "VGRKomplett" → "VGR Komplett"
    .trim();

/** Ganz kurze Form für Kalender-Titel: ohne Untertitel nach " - " */
export const sehrKurzTitel = (titel: string) => kurzTitel(titel).split(/\s+[-–]\s+/)[0];

/** Verständlicher Kursname ohne Modulkürzel und Semesterzusätze:
 *  "BW 1: Einführung in die Bildungspsychologie [V] (HWS 2026)" → "Bildungspsychologie",
 *  "CC 303 Quantitative Methoden VL [1. PG]" → "Quantitative Methoden". */
export function anzeigeName(name: string): string {
  const praefix = name.match(/^Klausur:?\s+/i)?.[0] ?? "";
  const kern = name
    .slice(praefix.length)
    .replace(/\s*\[[^\]]*\]|\s*\([^)]*\)/g, "")
    .replace(/^(?:[A-Z]{2,4}\s?\d{1,3}\s*\/\s*)+/, "") // "CC 302 / CC 303 …" → "CC 303 …"
    .replace(/^[A-Z]{2,4}\s?\d{1,3}\b\s*(?:B\.\s?Sc\.\s*WiPäd)?\s*:?\s*/, "")
    .replace(/^FSK\s+/, "")
    .replace(/,\s*Course\s+\w+$/i, "")
    .replace(/^Einführung in die\s+/i, "")
    .replace(/\s+(?:VL|Vorlesung)$/i, "")
    .trim();
  return praefix + (kern ? kern.charAt(0).toUpperCase() + kern.slice(1) : name.trim());
}

/** Umlaute in Dateinamen ("Einfuehrung" → "Einführung"), nur für bekannte Wortteile, damit "neue" oder "Quelle" heil bleiben. */
export function umlaute(s: string) {
  return s
    .replace(/Uebung/g, "Übung")
    .replace(/uebung/g, "übung")
    .replace(/Einfuehrung/gi, "Einführung")
    .replace(/Loesung/g, "Lösung")
    .replace(/loesung/g, "lösung")
    .replace(/Erlaeuterung/gi, "Erläuterung")
    .replace(/Pruefung/g, "Prüfung")
    .replace(/Uebersicht/g, "Übersicht")
    .replace(/([a-z])aet\b/g, "$1ät")
    .replace(/([a-z])aets/g, "$1äts");
}

/** Kürzel aus den VWL-Makro-Dateinamen (Mankiw-Kapitel) → verständlicher Name */
const KAPITEL: [RegExp, string][] = [
  [/^VGR\b/, "Volkswirtschaftliche Gesamtrechnung"],
  [/^CPI\b/, "Verbraucherpreisindex"],
  [/^Wachstum\b/, "Produktion und Wachstum"],
  [/^S\s?and\s?I\b/, "Sparen und Investition"],
  [/^UE\b/, "Arbeitslosigkeit"],
  [/^Money\b/, "Das monetäre System"],
  [/^M\s?and\s?Inf\b/, "Geldmengenwachstum und Inflation"],
  [/^Open\s?Econ\b/, "Offene Volkswirtschaft"],
  [/^ASAD/, "AS-AD-Modell"],
  [/^Stabilisier\w*/, "Stabilisierungspolitik"],
  [/^Phillips\s?Curve/i, "Phillips-Kurve"],
];

/** Nummer des Themas in Kurzform: "VL 03 (Teil 1)", "Kapitel 23", "Foliensatz 0", "Übung 02", "Modul 4", "Woche 3", "07" */
export function themaNummer(titel: string): string | null {
  const t = umlaute(titel);
  const teil = t.match(/\(Teil\s*(\d+)\)/i)?.[1];
  const mit = (x: string) => (teil ? `${x} (Teil ${teil})` : x);
  let m;
  if ((m = t.match(/Vorlesung\s*0?(\d{1,2})\b/i))) return mit(`VL ${m[1].padStart(2, "0")}`);
  if ((m = t.match(/Kapitel\s*(\d{1,2})/i))) return `Kapitel ${m[1]}`;
  if ((m = t.match(/^Lec(\d{1,2})/i))) return `Foliensatz ${m[1]}`;
  if ((m = t.match(/Übung\s*0?(\d{1,2})\b/))) return `Übung ${m[1].padStart(2, "0")}`;
  if ((m = t.match(/^(Modul|Woche)\s*(\d{1,2})\b/i))) return `${m[1]} ${m[2]}`;
  if ((m = t.match(/^GWP\s*0?(\d{1,2})\b/i))) return `VL ${m[1].padStart(2, "0")}`;
  if ((m = t.match(/^(\d{1,2})\s/))) return `VL ${m[1].padStart(2, "0")}`;
  return null;
}

/** Name aus der ersten Überschrift der Zusammenfassung ("# Analysis – Foliensatz 0: Aussagenlogik" → "Aussagenlogik") */
export function namAusZusammenfassung(z: string | null | undefined): string | null {
  const h = z?.match(/^#\s+(.+)$/m)?.[1];
  if (!h || z!.indexOf(h) > 400) return null; // nur eine Überschrift ganz oben zählt
  let s = h
    .replace(/\s*\([^)]*\)\s*$/g, "")
    .replace(/^(?:Analysis|GVWL|Bildungspsychologie)\s*[–:-]\s*/i, "")
    .replace(/^(?:GVWL\s+)?(?:Vorlesung|VL|Kapitel|Foliensatz|Modul|Woche|Übung|GWP)\s*\d+[a-z]?(?:\s*\(Teil\s*\d+\))?\s*(?:[–:-]\s*|\s+(?=[A-ZÄÖÜ]))/i, "")
    .replace(/^\d{1,2}\.?\s+/, "")
    .replace(/^(?:Übung\s*&\s*Tutorium|Übung und Tutorium)\s*[–:-]\s*/i, "")
    .replace(/\s*\([^)]*\)\s*$/g, "")
    .trim();
  if (!s || /^(?:Einführung)$/i.test(s) === false && s.length < 3) return null;
  if (s.length > 70) s = s.slice(0, 70).replace(/\s+\S*$/, "") + " …";
  return s;
}

/** Erste inhaltliche Zwischenüberschrift ("## 1. Folgen und Reihen" → "Folgen und Reihen") */
function ersteAbschnitt(z: string | null | undefined): string | null {
  for (const m of (z ?? "").matchAll(/^##\s+(.+)$/gm)) {
    const h = m[1].replace(/^\d+(?:\.\d+)*\.?\s+/, "").replace(/\s*\([^)]*\)\s*$/, "").trim();
    if (h && !/klausur|wichtigste|überblick|organisatorisch|einordnung|lernziele/i.test(h)) return h.length > 60 ? h.slice(0, 60).replace(/\s+\S*$/, "") + " …" : h;
  }
  return null;
}

/**
 * Verständlicher Thementitel: "Kapitel 23 – Volkswirtschaftliche Gesamtrechnung", "Foliensatz 0 – Aussagenlogik", "VL 01 – Einführung".
 * Nummer aus dem Dateinamen, Name aus der Überschrift der Zusammenfassung (sonst aus dem Dateinamen).
 */
export function schoenerTitel(titel: string, zusammenfassung?: string | null): string {
  if (istSchoenerTitel(titel)) return titel;
  const nr = themaNummer(titel);
  let name = namAusZusammenfassung(zusammenfassung);
  if (!name) {
    // Rest des Dateinamens ohne Nummer und Füllwörter
    let rest = umlaute(kurzTitel(titel))
      .replace(/^(?:GVWL\s+)?(?:Vorlesung|Kapitel|Modul|Woche|Übung)\s*\d+\s*/i, "")
      .replace(/^\d{1,2}\s+/, "")
      .replace(/^Lec\s?\d+\s*/i, "")
      .replace(/\(Teil\s*\d+\)\s*/i, "")
      .replace(/\s*Komplett\b|\s*\bUP\b|(?<=[a-z])UP\b/g, "")
      .replace(/\s*Analysis(?:\s?(?:NEU|BWL))?\s?\d{2}$/i, "")
      .replace(/^\s*[-–]\s*/, "")
      .trim();
    for (const [re, n] of KAPITEL) if (re.test(rest)) rest = n;
    const fuellwoerter = rest.replace(/GWP|GVWL|HWS\s?\d*|Übung|Tutorium|Vorlesung|und|[&+\d\s-]/gi, "");
    name = fuellwoerter ? rest : ersteAbschnitt(zusammenfassung);
  }
  if (nr && name && name.toLowerCase() !== nr.toLowerCase()) return `${nr} – ${name}`;
  return nr ?? name ?? umlaute(kurzTitel(titel));
}

/** Titel sieht schon aufgeräumt aus (enthält kein Dateinamen-Kauderwelsch mehr) */
export const istSchoenerTitel = (titel: string) =>
  !/HWS\s?2|HSW\s?2|Komplett|Lec\d|\.pdf|Uebung|Einfuehrung|aamp;|Update/i.test(titel) &&
  (/^(?:VL|Kapitel|Foliensatz|Übung|Modul|Woche) \d/.test(titel) || / – |: /.test(titel) || /^Einführung$/.test(titel));
