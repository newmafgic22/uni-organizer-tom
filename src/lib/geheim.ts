// Geheime Abzeichen (sieht man erst, wenn man sie hat) und Level-Meilensteine. Reine Logik.
import { ARTIKEL } from "./shop.ts";

export type GeheimKontext = {
  simPerfekt: boolean;
  comboRekord: number;
  legendaerGefunden: boolean;
  fachKomplett: boolean;
  jackpot: boolean;
  geisterstunde: boolean;
  unentschieden: boolean;
  wettGewinnMax: number;
};

export type Geheim = { id: string; emoji: string; name: string; text: string; erreicht: (k: GeheimKontext) => boolean };

export const GEHEIME: Geheim[] = [
  { id: "makellos", emoji: "💯", name: "Makellos", text: "100 % in einer Prüfungs-Simulation", erreicht: (k) => k.simPerfekt },
  { id: "unaufhaltsam", emoji: "⚡", name: "Unaufhaltsam", text: "30 richtige Antworten am Stück", erreicht: (k) => k.comboRekord >= 30 },
  { id: "glueckshand", emoji: "🦄", name: "Glückshand", text: "Ein legendäres Sammel-Item gefunden", erreicht: (k) => k.legendaerGefunden },
  { id: "komplettist", emoji: "📒", name: "Komplettist", text: "Ein Fach im Sammelalbum komplett", erreicht: (k) => k.fachKomplett },
  { id: "jackpot", emoji: "🎰", name: "Jackpot", text: "Einen exklusiven Skin aus der Tagesbox gezogen", erreicht: (k) => k.jackpot },
  { id: "geisterstunde", emoji: "👻", name: "Geisterstunde", text: "Zwischen 3 und 4 Uhr nachts gelernt", erreicht: (k) => k.geisterstunde },
  { id: "seelenverwandt", emoji: "🤝", name: "Seelenverwandt", text: "Ein Quizduell unentschieden gespielt", erreicht: (k) => k.unentschieden },
  { id: "highroller", emoji: "💸", name: "High Roller", text: "Eine Wette um mindestens 100 Münzen gewonnen", erreicht: (k) => k.wettGewinnMax >= 100 },
];

export const GEHEIM_XP = 50;

/** Meilensteine: Level → Münzen (die Skins dazu stehen im Shop-Katalog mit `meilenstein`) */
export const MEILENSTEINE: { level: number; muenzen: number }[] = [
  { level: 5, muenzen: 100 },
  { level: 10, muenzen: 250 },
  { level: 20, muenzen: 500 },
];
export const meilensteinSkins = (level: number) => ARTIKEL.filter((a) => a.meilenstein === level);
export const naechsterMeilenstein = (level: number) => MEILENSTEINE.find((m) => m.level > level) ?? null;
