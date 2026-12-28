// Erinnerungen an Klausuren und ILIAS-Fristen. Rein berechnet, nichts gespeichert.
// 1) In der App: Kasten „Nicht vergessen“ auf der Startseite.
// 2) Im Abo-Kalender: Mitteilungen auf iPhone/iPad (am Vortag und kurz vorher), ganz ohne Push der App.
import { istFrist, istKlausur, type Termin } from "./ical.ts";
import { anzeigeName } from "./lernen.ts";
import { fmtZeit, plusTage, tagKey, tagStart } from "./zeit.ts";

const STD = 3_600_000;

export type Erinnerung = {
  id: string;
  art: "klausur" | "frist";
  titel: string;
  /** Klausur: Beginn, Frist: Fristende */
  wann: Date;
  ganztags: boolean;
  ort?: string;
  /** Tag (Berlin), an dem es so weit ist */
  tag: string;
  /** volle Tage bis dahin (0 = heute) */
  inTagen: number;
};

const tageZwischen = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
const ohneKlausur = (titel: string) => anzeigeName(titel).replace(/^Klausur:?\s+/i, "");

/** Fristende; eine Frist bis 0:00 Uhr zählt noch zum Vortag, ganztägige Fristen enden am letzten Tag */
function fristEnde(t: Termin) {
  const tag = tagKey(t.ende.getTime() > t.start.getTime() ? new Date(t.ende.getTime() - 1) : t.ende);
  return { tag, wann: t.ende };
}

/** Was in den nächsten Tagen ansteht: Klausuren (Standard 3 Tage voraus) und ILIAS-Fristen (7 Tage voraus), nächstes zuerst. */
export function anstehend(termine: Termin[], jetzt = new Date(), tageKlausur = 3, tageFrist = 7): Erinnerung[] {
  const heute = tagKey(jetzt);
  const out: Erinnerung[] = [];
  const gesehen = new Set<string>();
  for (const t of termine) {
    const klausur = istKlausur(t);
    if ((!klausur && !istFrist(t)) || t.tagOffen) continue;
    const { tag, wann } = klausur ? { tag: tagKey(t.start), wann: t.start } : fristEnde(t);
    const n = tageZwischen(heute, tag);
    // vorbei: Klausur hat begonnen bzw. Frist ist abgelaufen (ganztags: der Tag ist vorbei)
    if (n < 0 || (!t.ganztags && wann.getTime() <= jetzt.getTime())) continue;
    if (n > (klausur ? tageKlausur : tageFrist)) continue;
    const titel = klausur ? ohneKlausur(t.titel) : anzeigeName(t.titel);
    const key = `${klausur}#${titel}#${tag}`;
    if (gesehen.has(key)) continue;
    gesehen.add(key);
    out.push({ id: t.id, art: klausur ? "klausur" : "frist", titel, wann, ganztags: t.ganztags, ort: t.ort?.split(/[,(]/)[0].trim() || undefined, tag, inTagen: n });
  }
  return out.sort((a, b) => a.inTagen - b.inTagen || a.wann.getTime() - b.wann.getTime());
}

/** Zeitpunkt am Tag key um h Uhr (Berlin) */
const um = (key: string, h: number) => new Date(tagStart(key).getTime() + h * STD);

/** Für den Abo-Kalender: je kommender Klausur ein kurzer Eintrag am Vorabend (18 Uhr) mit Mitteilung,
 *  dazu eine zweite Mitteilung 2 Stunden vor Beginn. */
export function klausurWecker(termine: Termin[], jetzt = new Date()): Termin[] {
  const out: Termin[] = [];
  const gesehen = new Set<string>();
  for (const t of termine) {
    if (!istKlausur(t) || t.tagOffen || t.start.getTime() <= jetzt.getTime()) continue;
    const name = ohneKlausur(t.titel);
    const tag = tagKey(t.start);
    if (gesehen.has(name + tag)) continue;
    gesehen.add(name + tag);
    const vorabend = um(plusTage(tag, -1), 18);
    const uhr = t.ganztags ? "" : ` um ${fmtZeit(t.start)} Uhr`;
    const ort = t.ort ? ` (${t.ort.split(/[,(]/)[0].trim()})` : "";
    const alarme = [{ wann: vorabend, text: `Morgen${uhr}: Klausur ${name}${ort}` }];
    if (!t.ganztags) alarme.push({ wann: new Date(t.start.getTime() - 2 * STD), text: `In 2 Stunden: Klausur ${name}${ort}` });
    out.push({
      id: `wecker-${name}-${tag}`,
      titel: `Morgen${uhr}: Klausur ${name}`,
      start: vorabend,
      ende: new Date(vorabend.getTime() + STD / 4),
      ganztags: false,
      ort: t.ort,
      beschreibung: "Studierendenausweis, Stifte und was für die Klausur erlaubt ist bereitlegen. Viel Erfolg!",
      kategorie: "Erinnerung",
      quelle: "sonstig",
      alarme: alarme.filter((a) => a.wann.getTime() > jetzt.getTime()),
    });
  }
  return out;
}

/** Für den Abo-Kalender: ILIAS-Fristen bekommen Mitteilungen 24 Stunden und 2 Stunden vor dem Ende
 *  (ganztägige: am Vorabend 18 Uhr und am Tag selbst 9 Uhr). */
export function mitFristAlarm(t: Termin, jetzt = new Date()): Termin {
  if (!istFrist(t)) return t;
  const { tag, wann } = fristEnde(t);
  const name = anzeigeName(t.titel);
  const alarme = t.ganztags
    ? [
        { wann: um(plusTage(tag, -1), 18), text: `Morgen fällig: ${name}` },
        { wann: um(tag, 9), text: `Heute fällig: ${name}` },
      ]
    : [
        { wann: new Date(wann.getTime() - 24 * STD), text: `Frist morgen um ${fmtZeit(wann)} Uhr: ${name}` },
        { wann: new Date(wann.getTime() - 2 * STD), text: `Frist in 2 Stunden: ${name}` },
      ];
  return { ...t, alarme: alarme.filter((a) => a.wann.getTime() > jetzt.getTime()) };
}
