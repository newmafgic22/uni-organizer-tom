// Münzen-Shop: Katalog, Kontostand, Wetten, Serien-Schutz, Boss-Items. Reine Funktionen (getestet in tests/shop.test.ts).

export const START_MUENZEN = 100;
/** 1 Münze je so viele XP */
export const XP_JE_MUENZE = 10;

export type Kategorie = "rahmen" | "hintergrund" | "animation" | "namensfarbe" | "theme" | "titel" | "sticker" | "schutz" | "joker" | "boss";

export type Artikel = {
  id: string;
  kategorie: Kategorie;
  name: string;
  emoji: string;
  preis: number;
  text: string;
  /** dauerhaft (einmal kaufen) oder Verbrauch (mehrfach kaufen, wird eingesetzt) */
  verbrauch?: boolean;
  /** CSS (Rahmen, Hintergrund, Namensfarbe) bzw. Wert (Titel, Sticker-Liste, Boss-Schaden) */
  wert?: string;
  schaden?: number;
};

export const KATEGORIEN: { id: Kategorie; titel: string; text: string }[] = [
  { id: "rahmen", titel: "Rahmen", text: "Um deinen Avatar, überall in der App" },
  { id: "hintergrund", titel: "Profil-Hintergründe", text: "Hinter deinem Kopf auf der Profilseite" },
  { id: "animation", titel: "Animierte Avatare", text: "Dein Avatar bewegt sich" },
  { id: "namensfarbe", titel: "Namensfarben", text: "Dein Name in Farbe" },
  { id: "theme", titel: "App-Themes", text: "Neue Farben für die ganze App (nur bei dir)" },
  { id: "titel", titel: "Titel", text: "Steht unter deinem Namen" },
  { id: "sticker", titel: "Sticker", text: "Zum Anstupsen und nach dem Duell" },
  { id: "schutz", titel: "Serien-Schutz", text: "Rettet deine Serie, wenn du gestern keine 10 Fragen geschafft hast" },
  { id: "joker", titel: "Duell-Joker", text: "Einmal pro Frage im Quizduell einsetzen" },
  { id: "boss", titel: "Boss-Items", text: "Extra-Schaden gegen einen Klausur-Boss" },
];

export const ARTIKEL: Artikel[] = [
  // Rahmen
  { id: "rahmen-neon", kategorie: "rahmen", name: "Neon", emoji: "💡", preis: 150, text: "Leuchtet in Cyan und Pink", wert: "linear-gradient(135deg,#22d3ee,#e879f9,#22d3ee)" },
  { id: "rahmen-lava", kategorie: "rahmen", name: "Lava", emoji: "🌋", preis: 200, text: "Heiß wie die Klausurenphase", wert: "linear-gradient(135deg,#7f1d1d,#f97316,#facc15,#7f1d1d)" },
  { id: "rahmen-galaxie", kategorie: "rahmen", name: "Galaxie", emoji: "🌌", preis: 250, text: "Sterne und Nebel", wert: "conic-gradient(#0f172a,#6d28d9,#db2777,#0ea5e9,#0f172a)" },
  // Hintergründe
  { id: "hg-sonne", kategorie: "hintergrund", name: "Sonnenuntergang", emoji: "🌅", preis: 100, text: "Warm und orange", wert: "linear-gradient(135deg,#fdba74 0%,#f472b6 55%,#8b5cf6 100%)" },
  { id: "hg-ozean", kategorie: "hintergrund", name: "Ozean", emoji: "🌊", preis: 100, text: "Tiefes Blau", wert: "linear-gradient(135deg,#67e8f9 0%,#3b82f6 50%,#1e3a8a 100%)" },
  { id: "hg-aurora", kategorie: "hintergrund", name: "Polarlicht", emoji: "🌌", preis: 180, text: "Grün und Violett", wert: "linear-gradient(135deg,#0f172a 0%,#10b981 40%,#8b5cf6 75%,#0f172a 100%)" },
  { id: "hg-bib", kategorie: "hintergrund", name: "Bibliothek", emoji: "📚", preis: 150, text: "Holz und Lampenlicht", wert: "linear-gradient(135deg,#451a03 0%,#92400e 50%,#fcd34d 100%)" },
  // Animationen
  { id: "ani-huepfen", kategorie: "animation", name: "Hüpfen", emoji: "🦘", preis: 120, text: "Hüpft fröhlich", wert: "avatar-huepfen" },
  { id: "ani-wackeln", kategorie: "animation", name: "Wackeln", emoji: "🫨", preis: 120, text: "Wackelt hin und her", wert: "avatar-wackeln" },
  { id: "ani-pulsieren", kategorie: "animation", name: "Pulsieren", emoji: "💓", preis: 150, text: "Pulsiert wie ein Herz", wert: "avatar-pulsieren" },
  { id: "ani-drehen", kategorie: "animation", name: "Drehen", emoji: "🌀", preis: 200, text: "Dreht sich langsam", wert: "avatar-drehen" },
  // Namensfarben
  { id: "name-gold", kategorie: "namensfarbe", name: "Gold", emoji: "🥇", preis: 100, text: "Glänzt golden", wert: "linear-gradient(90deg,#b45309,#facc15,#b45309)" },
  { id: "name-neon", kategorie: "namensfarbe", name: "Neon", emoji: "💡", preis: 120, text: "Cyan bis Pink", wert: "linear-gradient(90deg,#06b6d4,#d946ef)" },
  { id: "name-feuer", kategorie: "namensfarbe", name: "Feuer", emoji: "🔥", preis: 120, text: "Gelb bis Rot", wert: "linear-gradient(90deg,#f59e0b,#ef4444)" },
  { id: "name-regenbogen", kategorie: "namensfarbe", name: "Regenbogen", emoji: "🌈", preis: 180, text: "Alle Farben", wert: "linear-gradient(90deg,#ef4444,#f59e0b,#22c55e,#06b6d4,#8b5cf6)" },
  // App-Themes
  { id: "theme-neon", kategorie: "theme", name: "Dark Neon", emoji: "🌃", preis: 200, text: "Neon-Pink, im Dark Mode mit Leuchten", wert: "neon" },
  { id: "theme-schloss", kategorie: "theme", name: "Schloss-Blau", emoji: "🏰", preis: 200, text: "Dunkelblau und Rot wie ein Uni-Campus", wert: "schloss" },
  { id: "theme-wald", kategorie: "theme", name: "Wald", emoji: "🌲", preis: 200, text: "Ruhiges Grün", wert: "wald" },
  { id: "theme-sonne", kategorie: "theme", name: "Sonnenuntergang", emoji: "🌇", preis: 200, text: "Warmes Orange", wert: "sonne" },
  // Titel
  { id: "titel-vwl", kategorie: "titel", name: "📈 VWL-Gott", emoji: "📈", preis: 150, text: "Angebot und Nachfrage beten dich an", wert: "📈 VWL-Gott" },
  { id: "titel-kaffee", kategorie: "titel", name: "☕ Kaffee-Junkie", emoji: "☕", preis: 80, text: "Läuft auf Koffein", wert: "☕ Kaffee-Junkie" },
  { id: "titel-analysis", kategorie: "titel", name: "🧮 Analysis-Magier", emoji: "🧮", preis: 150, text: "Leitet alles ab", wert: "🧮 Analysis-Magier" },
  { id: "titel-nacht", kategorie: "titel", name: "🌙 Nachtschicht-Profi", emoji: "🌙", preis: 100, text: "Lernt, wenn alle schlafen", wert: "🌙 Nachtschicht-Profi" },
  { id: "titel-killer", kategorie: "titel", name: "🔪 Klausur-Killer", emoji: "🔪", preis: 200, text: "Klausuren haben Angst", wert: "🔪 Klausur-Killer" },
  { id: "titel-prof", kategorie: "titel", name: "👨‍🎓 Prof. Dr. Streber", emoji: "👨‍🎓", preis: 250, text: "Doppelt promoviert im Lernen", wert: "👨‍🎓 Prof. Dr. Streber" },
  { id: "titel-glueck", kategorie: "titel", name: "🍀 Glückspilz", emoji: "🍀", preis: 80, text: "Rät immer richtig", wert: "🍀 Glückspilz" },
  // Sticker
  { id: "sticker-tiere", kategorie: "sticker", name: "Tierisch", emoji: "🐶", preis: 60, text: "🐶 🐱 🦄 🐸", wert: "🐶|Wuff, komm lernen!;🐱|Miau, ich warte!;🦄|Du bist magisch!;🐸|Quak, Duell?" },
  { id: "sticker-hype", kategorie: "sticker", name: "Hype", emoji: "🚀", preis: 60, text: "🚀 💯 🎉 💪", wert: "🚀|Ab geht's!;💯|Hundert Prozent!;🎉|Party, gut gemacht!;💪|Wir schaffen das!" },
  { id: "sticker-trash", kategorie: "sticker", name: "Trash-Talk", emoji: "😏", preis: 80, text: "😏 🥱 🤡 💀", wert: "😏|Zu einfach.;🥱|War das alles?;🤡|Netter Versuch!;💀|Ich hab dich zerstört." },
  // Verbrauch
  { id: "schutz", kategorie: "schutz", name: "Serien-Schutz", emoji: "🛡️", preis: 100, text: "Zählt gestern für deine Serie mit", verbrauch: true },
  { id: "joker-5050", kategorie: "joker", name: "50:50", emoji: "✂️", preis: 30, text: "Streicht die Hälfte der falschen Antworten (Multiple Choice)", verbrauch: true },
  { id: "joker-zeit", kategorie: "joker", name: "Extra-Zeit", emoji: "⏳", preis: 30, text: "+15 Sekunden (nur bei Herausforderungen)", verbrauch: true },
  { id: "joker-doppelt", kategorie: "joker", name: "Doppelte Punkte", emoji: "✖️", preis: 40, text: "Diese Frage zählt doppelt", verbrauch: true },
  { id: "boss-feuerball", kategorie: "boss", name: "Feuerball", emoji: "🔥", preis: 100, text: "20 Extra-Treffer gegen einen Boss", verbrauch: true, schaden: 20 },
  { id: "boss-meteor", kategorie: "boss", name: "Meteor", emoji: "☄️", preis: 220, text: "50 Extra-Treffer gegen einen Boss", verbrauch: true, schaden: 50 },
];

export const artikel = (id: string) => ARTIKEL.find((a) => a.id === id);

export type Kauf = { id: string; user_id: string; artikel: string; preis: number; ziel: string | null; verbraucht_at: string | null; created_at: string };
export type WettDuell = { von: string; gegen: string; einsatz: number; status: string; gewinner: string | null };

/** Wettgewinne und -verluste je Person (nur fertige Duelle mit Sieger) */
export function wettSaldo(duelle: WettDuell[], person: string) {
  let s = 0;
  for (const d of duelle) {
    if (d.status !== "fertig" || !d.einsatz || !d.gewinner || ![d.von, d.gegen].includes(person)) continue;
    s += d.gewinner === person ? d.einsatz : -d.einsatz;
  }
  return s;
}

/** Offene Einsätze (laufende Duelle) sind reserviert */
export function reserviert(duelle: WettDuell[], person: string) {
  return duelle.filter((d) => ["offen", "laeuft"].includes(d.status) && d.einsatz > 0 && [d.von, d.gegen].includes(person)).reduce((s, d) => s + d.einsatz, 0);
}

export type Konto = { verdient: number; wetten: number; ausgegeben: number; reserviert: number; stand: number; frei: number };

export function konto(xpGesamt: number, kaeufe: Kauf[], duelle: WettDuell[], person: string): Konto {
  const verdient = START_MUENZEN + Math.floor(xpGesamt / XP_JE_MUENZE);
  const wetten = wettSaldo(duelle, person);
  const ausgegeben = kaeufe.filter((k) => k.user_id === person).reduce((s, k) => s + k.preis, 0);
  const res = reserviert(duelle, person);
  const stand = verdient + wetten - ausgegeben;
  return { verdient, wetten, ausgegeben, reserviert: res, stand, frei: stand - res };
}

/** Besitzt die Person diesen dauerhaften Artikel? */
export const besitzt = (kaeufe: Kauf[], person: string, id: string) => kaeufe.some((k) => k.user_id === person && k.artikel === id);

/** Noch nicht eingesetzte Verbrauchsartikel (z. B. Joker) */
export const vorrat = (kaeufe: Kauf[], person: string, id: string) => kaeufe.filter((k) => k.user_id === person && k.artikel === id && !k.verbraucht_at).length;

/** Tage, die per Serien-Schutz als Lerntag zählen */
export const schutzTage = (kaeufe: Kauf[], person: string) => new Set(kaeufe.filter((k) => k.user_id === person && k.artikel === "schutz" && k.ziel).map((k) => k.ziel!));

/** Extra-Treffer durch Boss-Items je Person für ein Fach */
export function bossItemSchaden(kaeufe: Kauf[], fachId: string) {
  const m = new Map<string, number>();
  for (const k of kaeufe) {
    if (k.ziel !== fachId) continue;
    const a = artikel(k.artikel);
    if (a?.schaden) m.set(k.user_id, (m.get(k.user_id) ?? 0) + a.schaden);
  }
  return m;
}

/** Sticker (zusätzliche Stupser) aus gekauften Packs */
export function stickerVon(kaeufe: Kauf[], person: string): Record<string, { emoji: string; text: string }> {
  const out: Record<string, { emoji: string; text: string }> = {};
  for (const a of ARTIKEL.filter((x) => x.kategorie === "sticker" && besitzt(kaeufe, person, x.id)))
    (a.wert ?? "").split(";").forEach((s, i) => {
      const [emoji, text] = s.split("|");
      out[`${a.id}-${i}`] = { emoji, text };
    });
  return out;
}

/** 50:50: welche falschen Antworten werden gestrichen? (die Hälfte, abgerundet, fest je Frage) */
export function fuenfzigFuenfzig(optionen: { richtig: boolean }[], seed: number) {
  const falsch = optionen.map((o, i) => (o.richtig ? -1 : i)).filter((i) => i >= 0);
  const n = Math.floor(falsch.length / 2);
  const sortiert = [...falsch].sort((a, b) => ((a * 7919 + seed) % 101) - ((b * 7919 + seed) % 101));
  return sortiert.slice(0, n);
}
