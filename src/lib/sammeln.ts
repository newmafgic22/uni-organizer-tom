// Sammel-Items pro Fach (findet man nur durchs Lernen), Tagesbox (Glücksrad) und Combo-Serie.
// Reine Logik ohne Datenbank, damit sie testbar bleibt.

export type Seltenheit = "gewoehnlich" | "selten" | "episch" | "legendaer";

export const SELTENHEIT: Record<Seltenheit, { name: string; gewicht: number; doppelt: number; farbe: string; ring: string }> = {
  gewoehnlich: { name: "Gewöhnlich", gewicht: 60, doppelt: 5, farbe: "#94a3b8", ring: "ring-zinc-300 dark:ring-zinc-600" },
  selten: { name: "Selten", gewicht: 25, doppelt: 10, farbe: "#3b82f6", ring: "ring-blue-400" },
  episch: { name: "Episch", gewicht: 12, doppelt: 25, farbe: "#a855f7", ring: "ring-purple-500" },
  legendaer: { name: "Legendär", gewicht: 3, doppelt: 60, farbe: "#f59e0b", ring: "ring-amber-400" },
};

export type SammelFach = { key: string; name: string; emoji: string; passt: RegExp };
export const SAMMEL_FAECHER: SammelFach[] = [
  { key: "vwl", name: "VWL", emoji: "📈", passt: /volkswirtschaft|vwl|eco 301/i },
  { key: "psy", name: "Psychologie", emoji: "🧠", passt: /psycholog|bw 1/i },
  { key: "ana", name: "Analysis", emoji: "📐", passt: /analysis/i },
  { key: "qm", name: "QM", emoji: "📊", passt: /quantitativ|\bqm\b/i },
  { key: "wip", name: "WiPäd", emoji: "🏫", passt: /wirtschaftsp|wipäd/i },
];
export const sammelFachVon = (kursName: string) => SAMMEL_FAECHER.find((f) => f.passt.test(kursName)) ?? null;

export type SammelItem = { id: string; fach: string; name: string; emoji: string; seltenheit: Seltenheit; text: string };

const I = (fach: string, id: string, emoji: string, name: string, seltenheit: Seltenheit, text: string): SammelItem => ({ id: `${fach}-${id}`, fach, emoji, name, seltenheit, text });

export const SAMMEL_ITEMS: SammelItem[] = [
  I("vwl", "angebot", "📉", "Angebotskurve", "gewoehnlich", "Steigt mit dem Preis. Meistens."),
  I("vwl", "nachfrage", "🛒", "Nachfragekurve", "gewoehnlich", "Fällt, wenn's teurer wird."),
  I("vwl", "opportunitaet", "🤔", "Opportunitätskosten", "gewoehnlich", "Was du stattdessen hättest tun können."),
  I("vwl", "hand", "✋", "Unsichtbare Hand", "selten", "Regelt den Markt, ohne dass man sie sieht."),
  I("vwl", "grenznutzen", "🍫", "Grenznutzen", "selten", "Die fünfte Tafel Schokolade macht weniger glücklich."),
  I("vwl", "smith", "🎩", "Adam Smith", "episch", "Vater der Volkswirtschaftslehre."),
  I("vwl", "keynes", "🎓", "Keynes", "episch", "Langfristig sind wir alle tot."),
  I("vwl", "zentralbank", "🏦", "Goldene Zentralbank", "legendaer", "Druckt Geld, aber nur für Profis."),

  I("psy", "glocke", "🔔", "Pawlows Glocke", "gewoehnlich", "Klingelt, und alle bekommen Hunger."),
  I("psy", "skinnerbox", "📦", "Skinner-Box", "gewoehnlich", "Hebel drücken, Belohnung kassieren."),
  I("psy", "gedaechtnis", "🗃️", "Arbeitsgedächtnis", "gewoehnlich", "Sieben plus minus zwei."),
  I("psy", "flow", "🌊", "Flow", "selten", "Wenn Lernen sich wie Zocken anfühlt."),
  I("psy", "zone", "🧗", "Zone der nächsten Entwicklung", "selten", "Mit Hilfe ein Stück weiter."),
  I("psy", "piaget", "🧒", "Piaget", "episch", "Assimilation und Akkommodation."),
  I("psy", "vygotsky", "🗣️", "Vygotsky", "episch", "Lernen ist sozial."),
  I("psy", "bobo", "🤡", "Banduras Bobo-Puppe", "legendaer", "Lernen am Modell, legendär umgehauen."),

  I("ana", "tangente", "📏", "Tangente", "gewoehnlich", "Berührt nur ganz kurz."),
  I("ana", "grenzwert", "🎯", "Grenzwert", "gewoehnlich", "Kommt immer näher, kommt nie an."),
  I("ana", "summe", "➕", "Summenzeichen", "gewoehnlich", "Ein großes Sigma für viel Arbeit."),
  I("ana", "kettenregel", "⛓️", "Kettenregel", "selten", "Außen mal innen."),
  I("ana", "euler", "🌿", "Eulersche Zahl", "selten", "2,71828… und ihre Ableitung ist sie selbst."),
  I("ana", "leibniz", "✒️", "Leibniz", "episch", "Erfand das dx."),
  I("ana", "newton", "🍎", "Newton", "episch", "Ein Apfel, eine Idee."),
  I("ana", "integral", "♾️", "Goldenes Integral", "legendaer", "Die Fläche unter allem."),

  I("qm", "mittelwert", "⚖️", "Mittelwert", "gewoehnlich", "Liegt irgendwo in der Mitte."),
  I("qm", "wuerfel", "🎲", "Fairer Würfel", "gewoehnlich", "Jede Seite mit 1/6."),
  I("qm", "histogramm", "📊", "Histogramm", "gewoehnlich", "Balken mit Gefühl für Klassen."),
  I("qm", "glocke", "🗻", "Glockenkurve", "selten", "Normal verteilt, normal schön."),
  I("qm", "korrelation", "🔗", "Korrelation", "selten", "Heißt noch lange nicht Kausalität."),
  I("qm", "gauss", "👑", "Gauß", "episch", "Fürst der Mathematik."),
  I("qm", "bayes", "🔮", "Bayes", "episch", "Glaubt an bedingte Wahrscheinlichkeiten."),
  I("qm", "stichprobe", "🥇", "Goldene Stichprobe", "legendaer", "Perfekt repräsentativ."),

  I("wip", "lernfeld", "🌾", "Lernfeld", "gewoehnlich", "Hier wächst Handlungskompetenz."),
  I("wip", "kompetenz", "🧩", "Kompetenz", "gewoehnlich", "Wissen, Können, Wollen."),
  I("wip", "berufsschule", "🏫", "Berufsschule", "gewoehnlich", "Ein Teil des dualen Systems."),
  I("wip", "dual", "🤝", "Duales System", "selten", "Betrieb und Schule Hand in Hand."),
  I("wip", "handlung", "🛠️", "Handlungsorientierung", "selten", "Lernen durch Tun."),
  I("wip", "kerschensteiner", "📜", "Kerschensteiner", "episch", "Vater der Berufsschule."),
  I("wip", "humboldt", "🏛️", "Humboldt", "episch", "Bildung als Selbstzweck."),
  I("wip", "kreide", "🖍️", "Goldene Kreide", "legendaer", "Schreibt nur richtige Antworten."),
];
export const sammelItem = (id: string) => SAMMEL_ITEMS.find((x) => x.id === id);

/** Chance auf einen Fund je richtiger Antwort */
export const FUND_CHANCE = 0.04;

/** Welches Item wird gefunden? r1 = Seltenheit, r2 = Item innerhalb der Seltenheit (beides 0..1) */
export function fundZiehen(fach: string, r1: number, r2: number): SammelItem | null {
  const liste = SAMMEL_ITEMS.filter((x) => x.fach === fach);
  if (!liste.length) return null;
  const summe = Object.values(SELTENHEIT).reduce((s, x) => s + x.gewicht, 0);
  let t = r1 * summe;
  let selt: Seltenheit = "gewoehnlich";
  for (const [k, v] of Object.entries(SELTENHEIT) as [Seltenheit, (typeof SELTENHEIT)[Seltenheit]][]) {
    if (t < v.gewicht) {
      selt = k;
      break;
    }
    t -= v.gewicht;
  }
  const pool = liste.filter((x) => x.seltenheit === selt);
  return pool[Math.min(pool.length - 1, Math.floor(r2 * pool.length))] ?? null;
}

/** Album: wie oft hat jede Person welches Item */
export function album(funde: { user_id: string; art: string; inhalt: { id?: string } }[], person: string) {
  const m = new Map<string, number>();
  for (const f of funde) if (f.art === "sammel" && f.user_id === person && f.inhalt.id) m.set(f.inhalt.id, (m.get(f.inhalt.id) ?? 0) + 1);
  return m;
}

// ---------- Tagesbox / Glücksrad ----------

export type Feld = { id: string; label: string; emoji: string; gewicht: number; muenzen?: number; artikel?: string; skin?: boolean; farbe: string };

/** 8 Felder des Glücksrads (Reihenfolge = Reihenfolge auf dem Rad) */
export const RAD: Feld[] = [
  { id: "m15", label: "15", emoji: "🪙", gewicht: 22, muenzen: 15, farbe: "#fde68a" },
  { id: "j5050", label: "50:50", emoji: "✂️", gewicht: 12, artikel: "joker-5050", farbe: "#bfdbfe" },
  { id: "m25", label: "25", emoji: "🪙", gewicht: 20, muenzen: 25, farbe: "#fcd34d" },
  { id: "jzeit", label: "+15 s", emoji: "⏳", gewicht: 8, artikel: "joker-zeit", farbe: "#c7d2fe" },
  { id: "m40", label: "40", emoji: "🪙", gewicht: 14, muenzen: 40, farbe: "#fbbf24" },
  { id: "jdoppelt", label: "×2", emoji: "✖️", gewicht: 10, artikel: "joker-doppelt", farbe: "#ddd6fe" },
  { id: "m75", label: "75", emoji: "💰", gewicht: 6, muenzen: 75, farbe: "#f59e0b" },
  { id: "skin", label: "Skin", emoji: "💎", gewicht: 8, skin: true, farbe: "#f0abfc" },
];

/** Feld nach Zufallszahl 0..1 ziehen (gewichtet) */
export function radZiehen(r: number): number {
  const summe = RAD.reduce((s, f) => s + f.gewicht, 0);
  let t = r * summe;
  for (let i = 0; i < RAD.length; i++) {
    if (t < RAD[i].gewicht) return i;
    t -= RAD[i].gewicht;
  }
  return RAD.length - 1;
}

/** Wenn alle exklusiven Skins schon da sind, gibt's stattdessen so viele Münzen */
export const SKIN_ERSATZ_MUENZEN = 150;

// ---------- Combo ----------

/** Combo-Stufen: ab 10 richtigen am Stück ×1,5, ab 20 ×2 (Bonus-XP auf jede weitere richtige Antwort) */
export function comboMulti(serie: number) {
  return serie >= 20 ? 2 : serie >= 10 ? 1.5 : 1;
}
/** Bonus-XP für eine richtige Antwort bei dieser Combo (Basis 10 XP) */
export const comboBonus = (serie: number) => Math.round(10 * (comboMulti(serie) - 1));

/** Wie viele richtige am Stück (neueste zuerst)? */
export function comboSerie(bewertungen: string[]) {
  let n = 0;
  for (const b of bewertungen) {
    if (b !== "richtig") break;
    n++;
  }
  return n;
}
