// Tagesziel, Serie und Klausur-Prognose (Beta) aus den gespeicherten Antworten.
import { fragenStatus, type Antwort, type ThemaInfo } from "@/lib/wiederholen";
import { plusTage, tagKey } from "@/lib/zeit";

/** Antworten pro Tag (Berliner Datum) */
export function proTag(zeiten: string[]) {
  const m = new Map<string, number>();
  for (const z of zeiten) {
    const k = tagKey(new Date(z));
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

/** Tage in Folge mit erreichtem Tagesziel; heute zählt mit, sobald es erreicht ist (sonst endet die Serie gestern). */
export function serie(tage: Map<string, number>, ziel: number, heute = tagKey(new Date())) {
  let n = 0;
  let tag = (tage.get(heute) ?? 0) >= ziel ? heute : plusTage(heute, -1);
  while ((tage.get(tag) ?? 0) >= ziel) {
    n++;
    tag = plusTage(tag, -1);
  }
  return n;
}

export type Prognose = {
  /** Anteil der Fragen, die jetzt sitzen (0–100) */
  jetzt: number;
  /** erwarteter Anteil zur Klausur, wenn das Tempo der letzten 7 Tage bleibt */
  erwartet: number;
  /** Fragen pro Tag, die bis zur Klausur neu sitzen müssen, um 80 % zu schaffen */
  proTagFuer80: number;
  /** im Schnitt neu sitzende Fragen pro Tag (letzte 7 Tage) */
  tempo: number;
};

/**
 * Prognose (Beta): Wie viel sitzt zur Klausur, wenn das Lerntempo der letzten 7 Tage bleibt?
 * "Sitzt" = zuletzt gewusst. Das ist eine grobe Hochrechnung, keine Notenvorhersage.
 */
export function prognose(themen: ThemaInfo[], antworten: Antwort[], klausur: Date, jetzt = Date.now()): Prognose | null {
  const n = themen.reduce((s, t) => s + t.anzahl, 0);
  if (!n) return null;
  const sitzt = (bis: number) =>
    fragenStatus(
      themen,
      antworten.filter((a) => Date.parse(a.created_at) <= bis),
      bis,
    ).filter((s) => s.serie >= 1).length;
  const s = sitzt(jetzt);
  const vorher = sitzt(jetzt - 7 * 86_400_000);
  const tempo = Math.max(0, (s - vorher) / 7);
  const tage = Math.max(0, (klausur.getTime() - jetzt) / 86_400_000);
  const erwartet = Math.min(n, s + tempo * tage);
  return {
    jetzt: Math.round((s / n) * 100),
    erwartet: Math.round((erwartet / n) * 100),
    proTagFuer80: tage >= 1 ? Math.max(0, Math.ceil((0.8 * n - s) / tage)) : 0,
    tempo: Math.round(tempo * 10) / 10,
  };
}

/** "1 Std. 25 Min." */
export function dauer(sekunden: number) {
  const min = Math.round(sekunden / 60);
  if (min < 60) return `${min} Min.`;
  return `${Math.floor(min / 60)} Std.${min % 60 ? ` ${min % 60} Min.` : ""}`;
}
