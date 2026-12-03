// „Deine Woche“: kleiner Wochen-Rückblick im Story-Stil (wie Spotify Wrapped). Reine Logik.

export type RueckblickEingabe = {
  name: string;
  montag: string;
  /** Tage der Woche (Mo–So) als YYYY-MM-DD */
  tage: string[];
  /** Antworten je Tag und Fach (nur diese Person) */
  antworten: { tag: string; fach: string; richtig: number; teilweise: number; falsch: number }[];
  /** Lernzeit in Sekunden je Tag */
  sekunden: Map<string, number>;
  /** XP je Tag (inkl. Bonus) */
  xpProTag: Map<string, number>;
  /** XP der Vorwoche */
  xpVorwoche: number;
  comboRekord: number;
  funde: { emoji: string; name: string; seltenheit: string }[];
  duelle: { gespielt: number; gewonnen: number };
  quizTage: number;
  /** Andere in der Gruppe (für den Vergleich) */
  andere: { name: string; xp: number }[];
};

export type Folie = { emoji: string; oben: string; gross: string; unten: string; farbe: string };

const WOCHENTAG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const zahl = (n: number) => n.toLocaleString("de-DE");

export function wochenRueckblick(e: RueckblickEingabe): { folien: Folie[]; xp: number; fragen: number } {
  const imZeitraum = e.antworten.filter((a) => e.tage.includes(a.tag));
  const fragen = imZeitraum.reduce((s, a) => s + a.richtig + a.teilweise + a.falsch, 0);
  const richtig = imZeitraum.reduce((s, a) => s + a.richtig, 0);
  const xp = e.tage.reduce((s, t) => s + (e.xpProTag.get(t) ?? 0), 0);
  const sek = e.tage.reduce((s, t) => s + (e.sekunden.get(t) ?? 0), 0);
  const lernTage = e.tage.filter((t) => imZeitraum.some((a) => a.tag === t)).length;

  const proTag = new Map<string, number>();
  for (const a of imZeitraum) proTag.set(a.tag, (proTag.get(a.tag) ?? 0) + a.richtig + a.teilweise + a.falsch);
  const besterTag = [...proTag].sort((a, b) => b[1] - a[1])[0];
  const proFach = new Map<string, number>();
  for (const a of imZeitraum) proFach.set(a.fach, (proFach.get(a.fach) ?? 0) + a.richtig + a.teilweise + a.falsch);
  const fach = [...proFach].sort((a, b) => b[1] - a[1])[0];

  const folien: Folie[] = [];
  folien.push({ emoji: "📼", oben: `Hey ${e.name}!`, gross: "Deine Woche", unten: `${datum(e.tage[0])} bis ${datum(e.tage[6])}`, farbe: "from-indigo-600 to-fuchsia-600" });
  if (!fragen) {
    folien.push({ emoji: "😴", oben: "Diese Woche war ruhig.", gross: "0 Fragen", unten: "Nächste Woche holst du alles raus!", farbe: "from-zinc-600 to-zinc-800" });
    return { folien, xp, fragen };
  }
  folien.push({ emoji: "📝", oben: "Du hast diese Woche", gross: `${zahl(fragen)} Fragen`, unten: `beantwortet, an ${lernTage} von 7 Tagen.`, farbe: "from-sky-500 to-indigo-600" });
  folien.push({
    emoji: "🎯",
    oben: "Davon wusstest du",
    gross: `${Math.round((richtig / fragen) * 100)} %`,
    unten: `${zahl(richtig)} richtig${sek >= 600 ? `, in ${dauer(sek)} Lernzeit` : ""}.`,
    farbe: "from-emerald-500 to-teal-600",
  });
  if (besterTag)
    folien.push({ emoji: "💯", oben: "Dein stärkster Tag war", gross: WOCHENTAG[new Date(`${besterTag[0]}T12:00:00Z`).getUTCDay()], unten: `mit ${zahl(besterTag[1])} Fragen.`, farbe: "from-orange-500 to-rose-500" });
  if (fach) folien.push({ emoji: "📚", oben: "Dein Fach der Woche", gross: fach[0], unten: `${zahl(fach[1])} Fragen, ${Math.round((fach[1] / fragen) * 100)} % von allem.`, farbe: "from-violet-500 to-purple-700" });
  if (e.comboRekord >= 5) folien.push({ emoji: "⚡", oben: "Deine längste Combo", gross: `${e.comboRekord} am Stück`, unten: e.comboRekord >= 20 ? "Doppelte XP. Wahnsinn!" : e.comboRekord >= 10 ? "Damit hattest du ×1,5 XP." : "Ab 10 gibt's Bonus-XP.", farbe: "from-amber-400 to-orange-600" });
  if (e.funde.length) {
    const best = [...e.funde].sort((a, b) => RANG.indexOf(b.seltenheit) - RANG.indexOf(a.seltenheit))[0];
    folien.push({ emoji: best.emoji, oben: `${e.funde.length} Sammel-Item${e.funde.length === 1 ? "" : "s"} gefunden`, gross: best.name, unten: "war dein bester Fund.", farbe: "from-yellow-400 to-amber-600" });
  }
  if (e.duelle.gespielt || e.quizTage)
    folien.push({
      emoji: "⚔️",
      oben: "Spiele",
      gross: e.duelle.gespielt ? `${e.duelle.gewonnen}/${e.duelle.gespielt} Duelle` : `${e.quizTage}× Tages-Quiz`,
      unten: [e.duelle.gespielt ? `${e.duelle.gewonnen} gewonnen` : "", e.quizTage ? `${e.quizTage}× Tages-Quiz gespielt` : ""].filter(Boolean).join(", ") + ".",
      farbe: "from-red-500 to-pink-600",
    });
  const diff = xp - e.xpVorwoche;
  folien.push({
    emoji: diff >= 0 ? "📈" : "📉",
    oben: "Zusammen gab das",
    gross: `${zahl(xp)} XP`,
    unten: e.xpVorwoche ? `${diff >= 0 ? "+" : ""}${zahl(diff)} XP im Vergleich zur Vorwoche.` : "Deine erste Woche mit XP!",
    farbe: "from-indigo-500 to-blue-700",
  });
  if (e.andere.length) {
    const alle = [...e.andere, { name: "Du", xp }].sort((a, b) => b.xp - a.xp);
    const platz = alle.findIndex((x) => x.name === "Du") + 1;
    const anderer = e.andere[0];
    folien.push({
      emoji: platz === 1 ? "👑" : "🥈",
      oben: platz === 1 ? "Und damit warst du" : "Knapp dahinter:",
      gross: platz === 1 ? "Platz 1!" : `Platz ${platz}`,
      unten: `${anderer.name}: ${zahl(anderer.xp)} XP. ${platz === 1 ? "Verteidige den Thron!" : "Nächste Woche holst du dir die Krone."}`,
      farbe: platz === 1 ? "from-amber-400 to-yellow-600" : "from-slate-500 to-slate-700",
    });
  }
  return { folien, xp, fragen };
}

const RANG = ["gewoehnlich", "selten", "episch", "legendaer"];
const datum = (t: string) => new Date(`${t}T12:00:00Z`).toLocaleDateString("de-DE", { day: "numeric", month: "short", timeZone: "UTC" });
function dauer(sek: number) {
  const h = Math.floor(sek / 3600);
  const m = Math.round((sek % 3600) / 60);
  return h ? `${h} Std. ${m} Min.` : `${m} Min.`;
}

/** Welche Woche zeigt der Rückblick? Sonntag: die laufende, sonst die letzte abgeschlossene. */
export function rueckblickMontag(heute: string, montagHeute: string, plusTage: (t: string, n: number) => string) {
  const wt = new Date(`${heute}T12:00:00Z`).getUTCDay();
  return wt === 0 ? montagHeute : plusTage(montagHeute, -7);
}
