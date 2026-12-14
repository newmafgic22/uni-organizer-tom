// Kalibrierung: Wie gut passte unsere Vorbereitung zur echten Klausur?
// Rein berechnet (keine KI): jede Aufgabe der echten Klausur wird per Textähnlichkeit mit unserem Material verglichen
// (Altklausuren, Probeklausuren, Fragen aus Vorlesungen, Übungsblätter, Karteikarten), dazu die Themen-Einschätzung
// (wie oft kam eine Vorlesung in den Altklausuren dran?) gegen die echte Verteilung.
// Daraus entsteht je Fach eine Kalibrierung und über alle eingetragenen Klausuren fachübergreifende Faustregeln.
// Läuft automatisch, sobald eine echte Klausur in src/lib/echteKlausuren.ts steht (Bericht /lernen/kalibrierung).
// Wichtig (Tom): Jedes Fach ist anders. Übertragen werden nur Meta-Werte (wie aussagekräftig Altklausuren und
// Themen-Häufigkeiten waren), nie Stil oder Themen eines Fachs auf ein anderes.

import { haeufigkeitsAnteil } from "./altklausur.ts";

export type Quelle = "altklausur" | "probeklausur" | "frage" | "uebung" | "karte";
export const QUELLE_NAME: Record<Quelle, string> = {
  altklausur: "Altklausuren",
  probeklausur: "Probeklausuren",
  frage: "Fragen zu den Vorlesungen",
  uebung: "Übungsblätter",
  karte: "Karteikarten",
};

export type Typ = "mc" | "rechnen" | "offen";

/** Ein Stück Lernmaterial (eine Frage, Aufgabe oder Karte) */
export type MaterialItem = {
  quelle: Quelle;
  /** z. B. "Altklausur 2024 T1", "Probeklausur 3", "VL 07 – Oligopol" */
  herkunft: string;
  text: string;
  typ: Typ;
  /** Vorlesung/Kapitel, zu dem das Material gehört (bei Altklausuren die zugeordnete Vorlesung) */
  vorlesung?: string;
  /** Jahr (Altklausuren) */
  jahr?: number;
};

/** Eine Aufgabe der echten Klausur */
export type EchteKlausurAufgabe = { id: string; text: string; typ: Typ; thema: string; vorlesung?: string };

// ---------- Textähnlichkeit ----------

const STOPP = new Set(
  (
    "aber alle allem allen aller alles als also am an auch auf aus bei beim bin bis bzw da dabei damit dann das dass dem den denen der deren des desto dessen die dies diese diesem diesen dieser dieses doch dort du durch ein eine einem einen einer eines einige er es etwa euro fall falls folgende folgenden folgender folgendes für gegen gibt gilt hat hier ihr ihre im immer in indem ins ist je jede jedem jeden jeder jedes kann kein keine keinen können man mehr mit nach nicht noch nur ob oder ohne pro richtig falsch richtige falsche sein seine sich sie sind so sodass soll sowie über um und uns unter viel vom von vor wahr war was weil welche welchem welchen welcher welches wenn wer werden wie wird wir wo zu zum zur zwei drei aussage aussagen trifft zutreffend gegeben betraegt beträgt hoch hoehe höhe nehmen sie an angenommen folgt gleich jeweils ihnen ihrer"
  ).split(" "),
);

const umlaute = (s: string) => s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");

/** einfache deutsche Grundform: häufige Endungen weg (Nachfragekurve/Nachfragekurven → nachfragekurv) */
function stamm(w: string) {
  // bis zu zwei Endungen (Gütern → Güter → Güt), damit Ein- und Mehrzahl zusammenfallen
  for (let runde = 0; runde < 2; runde++) {
    const e = ["ungen", "ung", "en", "er", "es", "e", "n", "s"].find((x) => w.length - x.length >= 4 && w.endsWith(x));
    if (!e) break;
    w = w.slice(0, -e.length);
  }
  return w;
}

/** Wörter eines Textes ohne Füllwörter und Zahlen; lange Wörter zusätzlich mit ihrem Anfang (Komposita: Nachfragefunktion ≈ Nachfrage) */
export function woerter(text: string): string[] {
  const out: string[] = [];
  for (const roh of umlaute(text).split(/[^a-z0-9]+/)) {
    if (roh.length < 3 || /^\d+$/.test(roh) || STOPP.has(roh)) continue;
    const w = stamm(roh);
    out.push(w);
    if (w.length >= 10) out.push(w.slice(0, 7) + "…");
  }
  return out;
}

type Vektor = Map<string, number>;

/** TF-IDF-Index über alle Texte (Material und Klausur zusammen, damit seltene Fachwörter stärker zählen) */
export function index(texte: string[]) {
  const df = new Map<string, number>();
  const tfs = texte.map((t) => {
    const tf = new Map<string, number>();
    for (const w of woerter(t)) tf.set(w, (tf.get(w) ?? 0) + 1);
    for (const w of tf.keys()) df.set(w, (df.get(w) ?? 0) + 1);
    return tf;
  });
  const n = texte.length;
  const vek = (tf: Map<string, number>): Vektor => {
    const v: Vektor = new Map();
    let norm = 0;
    for (const [w, f] of tf) {
      const x = (1 + Math.log(f)) * Math.log(1 + n / (df.get(w) ?? 1));
      v.set(w, x);
      norm += x * x;
    }
    norm = Math.sqrt(norm) || 1;
    for (const [w, x] of v) v.set(w, x / norm);
    return v;
  };
  return tfs.map(vek);
}

export function kosinus(a: Vektor, b: Vektor) {
  const [k, g] = a.size < b.size ? [a, b] : [b, a];
  let s = 0;
  for (const [w, x] of k) s += x * (g.get(w) ?? 0);
  return s;
}

/** ab hier gilt eine Aufgabe als „sehr ähnlich geübt“ bzw. „ähnlich“ (an GVWL 2026 eingestellt, siehe Test) */
export const SEHR_AEHNLICH = 0.45;
export const AEHNLICH = 0.28;

// ---------- Abgleich ----------

export type Treffer = { score: number; herkunft: string; text: string; typ: Typ };
export type AufgabenAbgleich = {
  id: string;
  thema: string;
  typ: Typ;
  vorlesung: string | null;
  /** bester Treffer je Quelle */
  beste: Partial<Record<Quelle, Treffer>>;
  /** sehr ähnlich / ähnlich / nur das Thema (Vorlesung) kam im Material vor / gar nicht */
  stufe: "sehr" | "aehnlich" | "thema" | "fehlt";
  /** Typ-Treffer: gab es ähnliches Material im selben Aufgabentyp (MC/Rechnen)? */
  typGeuebt: boolean;
};

const STUFE_RANG = { sehr: 3, aehnlich: 2, thema: 1, fehlt: 0 } as const;

export function abgleichen(aufgaben: EchteKlausurAufgabe[], material: MaterialItem[]): AufgabenAbgleich[] {
  const vek = index([...aufgaben.map((a) => a.text), ...material.map((m) => m.text)]);
  const av = vek.slice(0, aufgaben.length);
  const mv = vek.slice(aufgaben.length);
  const vorlesungen = new Set(material.map((m) => m.vorlesung).filter(Boolean));
  return aufgaben.map((a, i) => {
    const scores = material.map((m, j) => ({ m, s: kosinus(av[i], mv[j]) }));
    const beste: Partial<Record<Quelle, Treffer>> = {};
    for (const { m, s } of scores) {
      const alt = beste[m.quelle];
      if (!alt || s > alt.score) beste[m.quelle] = { score: Math.round(s * 1000) / 1000, herkunft: m.herkunft, text: m.text, typ: m.typ };
    }
    // Vorlesung: vorgegeben, sonst Mehrheit der 7 ähnlichsten Materialstücke mit Vorlesung
    // (eine vorgegebene Vorlesung zählt nur, wenn es sie im Material gibt, sonst hat sich z. B. ihr Titel geändert)
    let vorlesung = a.vorlesung && vorlesungen.has(a.vorlesung) ? a.vorlesung : null;
    if (!vorlesung) {
      const stimmen = new Map<string, number>();
      scores
        .filter((x) => x.m.vorlesung && x.s >= 0.1)
        .sort((x, y) => y.s - x.s)
        .slice(0, 7)
        .forEach((x) => stimmen.set(x.m.vorlesung!, (stimmen.get(x.m.vorlesung!) ?? 0) + x.s));
      vorlesung = [...stimmen].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
    }
    const max = Math.max(0, ...Object.values(beste).map((t) => t!.score));
    const stufe = max >= SEHR_AEHNLICH ? "sehr" : max >= AEHNLICH ? "aehnlich" : vorlesung && vorlesungen.has(vorlesung) ? "thema" : "fehlt";
    const typGeuebt = scores.some((x) => x.s >= AEHNLICH && x.m.typ === a.typ);
    return { id: a.id, thema: a.thema, typ: a.typ, vorlesung, beste, stufe, typGeuebt };
  });
}

/** Lernthemen (Vorlesungen, Altklausuren, Übungsblätter mit Katalog und KI-Karten) und Probeklausuren als Material */
export function materialAus(
  themen: { titel: string; art?: string | null; katalog?: unknown[] | null; karten?: unknown[] | null }[],
  probe: { titel: string; aufgaben: { f: string; o?: string[]; z?: number }[] }[] = [],
): MaterialItem[] {
  const out: MaterialItem[] = [];
  type F = { frage?: string; antwort?: string; quelle?: string; vorlesung?: string; optionen?: { text?: string }[] };
  for (const t of themen) {
    const uebung = /^Übungsblatt\b/i.test(t.titel);
    const jahr = Number(t.titel.match(/(?:19|20)\d\d/)?.[0]) || undefined;
    for (const f of (t.katalog ?? []) as F[]) {
      if (!f || typeof f.frage !== "string") continue;
      const text = [f.frage, ...(f.optionen ?? []).map((o) => o?.text ?? "")].join(" ");
      if (t.art === "altklausur") {
        const typ: Typ = f.optionen?.length
          ? "mc"
          : /rechen/i.test(f.quelle ?? "") || /^[-−]?[\d.,]+\s*(%|€|euro|mrd\.?|mio\.?)?\.?$/i.test((f.antwort ?? "").trim())
            ? "rechnen"
            : "offen";
        out.push({ quelle: uebung ? "uebung" : "altklausur", herkunft: t.titel, text, typ, vorlesung: f.vorlesung, jahr: uebung ? undefined : jahr });
      } else out.push({ quelle: "frage", herkunft: t.titel, text, typ: f.optionen?.length ? "mc" : "offen", vorlesung: t.titel });
    }
    if (t.art !== "altklausur")
      for (const k of (t.karten ?? []) as { vorne?: string; hinten?: string }[])
        if (k?.vorne) out.push({ quelle: "karte", herkunft: t.titel, text: `${k.vorne} ${k.hinten ?? ""}`, typ: "offen", vorlesung: t.titel });
  }
  for (const k of probe)
    for (const a of k.aufgaben) out.push({ quelle: "probeklausur", herkunft: k.titel, text: [a.f, ...(a.o ?? [])].join(" "), typ: a.z !== undefined ? "rechnen" : a.o ? "mc" : "offen" });
  return out;
}

// ---------- Auswertung je Fach ----------

export type ThemenZeile = { vorlesung: string; erwartet: number; echt: number };
export type Kalibrierung = {
  fach: string;
  klausur: string;
  aufgaben: number;
  /** Anteil der Klausuraufgaben, deren Thema (Vorlesung) in unserem Material vorkam */
  themenTreffer: number;
  /** Anteil, zu dem wir mindestens eine ähnliche Aufgabe hatten (irgendeine Quelle) */
  aufgabenTreffer: number;
  /** Anteil sehr ähnlich geübt */
  sehrAehnlich: number;
  /** je Quelle: Anteil der Klausuraufgaben mit ähnlichem Material aus dieser Quelle */
  jeQuelle: Partial<Record<Quelle, number>>;
  /** Altklausuren: Anteil Themen (Vorlesungen) der echten Klausur, die in Altklausuren vorkamen */
  altThemen: number;
  /** wie viele Klausuraufgaben fielen in die Vorlesungen, die laut Altklausuren am häufigsten drankommen (obere Hälfte)? */
  haeufigkeitsTreffer: number;
  /** Übereinstimmung erwartete gegen echte Themenverteilung (0 = keine, 1 = perfekt) */
  themenPassung: number;
  themen: ThemenZeile[];
  /** Altklausuren, die am meisten Aufgaben getroffen haben */
  besteAltklausuren: { herkunft: string; treffer: number }[];
  /** Trefferquote der neuesten Altklausuren (letzte 3 Jahre) gegen ältere */
  altNeuGegenAlt: { neu: number; alt: number } | null;
  /** Format: Anteil Rechenaufgaben echt gegen Probeklausuren/Material */
  rechnenEcht: number;
  rechnenProbe: number | null;
  /** Typ passend geübt (MC als MC, Rechnen als Rechnen) */
  typGeuebt: number;
  abgleich: AufgabenAbgleich[];
};

const anteil = (n: number, von: number) => (von ? Math.round((n / von) * 1000) / 1000 : 0);

export function kalibrieren(
  fach: string,
  klausur: string,
  aufgaben: EchteKlausurAufgabe[],
  material: MaterialItem[],
): Kalibrierung {
  const abgleich = abgleichen(aufgaben, material);
  const n = aufgaben.length;
  const jeQuelle: Partial<Record<Quelle, number>> = {};
  for (const q of Object.keys(QUELLE_NAME) as Quelle[]) {
    if (!material.some((m) => m.quelle === q)) continue;
    jeQuelle[q] = anteil(abgleich.filter((x) => (x.beste[q]?.score ?? 0) >= AEHNLICH).length, n);
  }

  // Themen-Einschätzung aus den Altklausuren: Ø Aufgaben je Vorlesung pro Altklausur, hochgerechnet auf diese Klausur
  const alt = material.filter((m) => m.quelle === "altklausur");
  const altKlausuren = new Set(alt.map((m) => m.herkunft));
  const proVl = new Map<string, number>();
  for (const m of alt) if (m.vorlesung) proVl.set(m.vorlesung, (proVl.get(m.vorlesung) ?? 0) + 1);
  const altMitVl = [...proVl.values()].reduce((s, x) => s + x, 0);
  const echtVl = new Map<string, number>();
  for (const x of abgleich) if (x.vorlesung) echtVl.set(x.vorlesung, (echtVl.get(x.vorlesung) ?? 0) + 1);
  const echtMitVl = [...echtVl.values()].reduce((s, x) => s + x, 0);
  const alleVl = new Set([...proVl.keys(), ...echtVl.keys()]);
  const themen: ThemenZeile[] = [...alleVl]
    .map((vorlesung) => ({
      vorlesung,
      erwartet: altMitVl ? Math.round(((proVl.get(vorlesung) ?? 0) / altMitVl) * echtMitVl * 10) / 10 : 0,
      echt: echtVl.get(vorlesung) ?? 0,
    }))
    .sort((a, b) => b.echt - a.echt || b.erwartet - a.erwartet);
  // Passung: 1 − halbe Summe der Abweichungen der Anteile (Total Variation)
  const tv =
    altMitVl && echtMitVl
      ? themen.reduce((s, t) => s + Math.abs((proVl.get(t.vorlesung) ?? 0) / altMitVl - t.echt / echtMitVl), 0) / 2
      : 1;
  // obere Hälfte der häufigsten Vorlesungen (nach Altklausur-Masse)
  const sortiert = [...proVl].sort((a, b) => b[1] - a[1]);
  const oben = new Set<string>();
  let masse = 0;
  for (const [vl, c] of sortiert) {
    if (masse >= altMitVl / 2) break;
    oben.add(vl);
    masse += c;
  }
  const haeufigkeitsTreffer = anteil(abgleich.filter((x) => x.vorlesung && oben.has(x.vorlesung)).length, echtMitVl);

  // Welche Altklausur traf am meisten? (je Klausuraufgabe die ähnlichste Aufgabe dieser Altklausur)
  const vek = index([...aufgaben.map((a) => a.text), ...alt.map((m) => m.text)]);
  const treffProAlt = new Map<string, number>();
  aufgaben.forEach((_, i) => {
    const bestJe = new Map<string, number>();
    alt.forEach((m, j) => bestJe.set(m.herkunft, Math.max(bestJe.get(m.herkunft) ?? 0, kosinus(vek[i], vek[aufgaben.length + j]))));
    for (const [h, s] of bestJe) if (s >= AEHNLICH) treffProAlt.set(h, (treffProAlt.get(h) ?? 0) + 1);
  });
  const besteAltklausuren = [...altKlausuren]
    .map((herkunft) => ({ herkunft, treffer: treffProAlt.get(herkunft) ?? 0 }))
    .sort((a, b) => b.treffer - a.treffer || b.herkunft.localeCompare(a.herkunft))
    .slice(0, 5);
  const jahre = [...new Set(alt.map((m) => m.jahr).filter((j): j is number => !!j))].sort((a, b) => b - a);
  let altNeuGegenAlt: Kalibrierung["altNeuGegenAlt"] = null;
  if (jahre.length >= 4) {
    const neuJahre = new Set(jahre.slice(0, 3));
    const schnitt = (filter: (j: number) => boolean) => {
      const l = [...altKlausuren].filter((h) => {
        const j = alt.find((m) => m.herkunft === h)?.jahr;
        return j !== undefined && filter(j);
      });
      return l.length ? anteil(l.reduce((s, h) => s + (treffProAlt.get(h) ?? 0), 0) / l.length, n) : 0;
    };
    altNeuGegenAlt = { neu: schnitt((j) => neuJahre.has(j)), alt: schnitt((j) => !neuJahre.has(j)) };
  }

  const probe = material.filter((m) => m.quelle === "probeklausur");
  return {
    fach,
    klausur,
    aufgaben: n,
    themenTreffer: anteil(abgleich.filter((x) => x.stufe !== "fehlt").length, n),
    aufgabenTreffer: anteil(abgleich.filter((x) => STUFE_RANG[x.stufe] >= 2).length, n),
    sehrAehnlich: anteil(abgleich.filter((x) => x.stufe === "sehr").length, n),
    jeQuelle,
    altThemen: anteil(abgleich.filter((x) => x.vorlesung && proVl.has(x.vorlesung)).length, echtMitVl),
    haeufigkeitsTreffer,
    themenPassung: Math.round((1 - tv) * 1000) / 1000,
    themen,
    besteAltklausuren,
    altNeuGegenAlt,
    rechnenEcht: anteil(aufgaben.filter((a) => a.typ === "rechnen").length, n),
    rechnenProbe: probe.length ? anteil(probe.filter((m) => m.typ === "rechnen").length, probe.length) : null,
    typGeuebt: anteil(abgleich.filter((x) => x.typGeuebt).length, n),
    abgleich,
  };
}

// ---------- Faustregeln (fachübergreifend) ----------

export type Faustregeln = {
  /** auf wie vielen echten Klausuren die Werte beruhen (0 = Startwerte ohne Erfahrung) */
  basis: number;
  /** Anteil der Klausuraufgaben mit ähnlicher Altklausur-Aufgabe */
  altAufgaben: number;
  /** Anteil der Klausur-Themen, die in Altklausuren vorkamen */
  altThemen: number;
  /** wie gut die Altklausur-Häufigkeit die echte Themenverteilung vorhersagt (0–1) */
  themenPassung: number;
  /** Anteil der Klausuraufgaben, zu denen wir überhaupt ähnliches Material hatten */
  abdeckung: number;
  /** Probeklausur/Simulation lag so viele Prozentpunkte über dem echten Ergebnis (positiv = zu optimistisch) */
  probeUeberschaetzung: number | null;
};

/** ohne jede echte Klausur: neutrale Startwerte */
export const START_FAUSTREGELN: Faustregeln = { basis: 0, altAufgaben: 0.5, altThemen: 0.85, themenPassung: 0.5, abdeckung: 0.8, probeUeberschaetzung: null };

const mittel = (l: number[]) => Math.round((l.reduce((s, x) => s + x, 0) / l.length) * 1000) / 1000;

export function faustregeln(kalibrierungen: Kalibrierung[], ueberschaetzung: number[] = []): Faustregeln {
  if (!kalibrierungen.length) return { ...START_FAUSTREGELN, probeUeberschaetzung: ueberschaetzung.length ? mittel(ueberschaetzung) : null };
  return {
    basis: kalibrierungen.length,
    altAufgaben: mittel(kalibrierungen.map((k) => k.jeQuelle.altklausur ?? 0)),
    altThemen: mittel(kalibrierungen.map((k) => k.altThemen)),
    themenPassung: mittel(kalibrierungen.map((k) => k.themenPassung)),
    abdeckung: mittel(kalibrierungen.map((k) => k.aufgabenTreffer)),
    probeUeberschaetzung: ueberschaetzung.length ? mittel(ueberschaetzung) : null,
  };
}

// ---------- Nutzung beim Lernen ----------

/**
 * Gewicht eines Lernthemas beim Üben (1 = normal). Vorlesungen, die laut Altklausuren oft drankommen, kommen öfter dran,
 * und zwar umso stärker, je verlässlicher die Häufigkeit war (themenPassung). Altklausur-Themen selbst bekommen
 * zusätzlich Gewicht, je öfter Altklausur-Aufgaben in echten Klausuren ähnlich wiederkamen (altAufgaben).
 * Immer zwischen 0,5 und 2,5, damit kein Thema ganz verschwindet.
 */
export function themenGewicht(
  thema: { id: string; art?: string | null },
  haeufigkeit: Map<string, number>,
  regeln: Pick<Faustregeln, "themenPassung" | "altAufgaben">,
) {
  let g = 1;
  if (thema.art === "altklausur") g += regeln.altAufgaben;
  else if (haeufigkeit.size) {
    const werte = [...haeufigkeit.values()];
    const schnitt = werte.reduce((s, x) => s + x, 0) / werte.length || 1;
    const rel = (haeufigkeit.get(thema.id) ?? 0) / schnitt; // 0 = kam nie, 1 = durchschnittlich, 2 = doppelt so oft
    g += regeln.themenPassung * (rel - 1);
  }
  return Math.min(2.5, Math.max(0.5, Math.round(g * 100) / 100));
}

/** Wie oft verweisen Altklausur-Aufgaben auf welche Vorlesung (stelle_thema)? */
export function altHaeufigkeit(themen: { art?: string | null; katalog?: unknown[] | null }[]) {
  const h = new Map<string, number>();
  for (const t of themen)
    if (t.art === "altklausur")
      for (const f of (t.katalog ?? []) as { stelle_thema?: string; quelle?: string }[])
        if (f?.stelle_thema && haeufigkeitsAnteil(f) > 0) h.set(f.stelle_thema, (h.get(f.stelle_thema) ?? 0) + haeufigkeitsAnteil(f));
  return h;
}

/** Prognose nach Erfahrung: Nur der Teil der Klausur, zu dem wir ähnliches Material hatten, wird durch Üben abgedeckt */
export function kalibrierteBereitschaft(prozent: number, regeln: Pick<Faustregeln, "abdeckung">) {
  // Was nicht abgedeckt ist, löst man erfahrungsgemäß etwa zur Hälfte mit Verständnis
  const p = prozent * regeln.abdeckung + prozent * (1 - regeln.abdeckung) * 0.5;
  return Math.round(p);
}
