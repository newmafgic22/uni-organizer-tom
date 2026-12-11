// Teile einer Vorlesung, die nicht klausurrelevant sind (z. B. weil die Vorlesung nicht mehr dazu kam).
// Der Lernlauf bekommt nur den relevanten Teil der Folien und einen klaren Hinweis; fertige Themen werden einmal neu erstellt.
// Gilt für alle, die das Material sehen (Mitglieder wie Fynn lesen Toms Themen mit).

export type Stoffgrenze = {
  /** Datei der Vorlesung (PDF und PPTX) */
  datei: RegExp;
  /** dasselbe als SQL-Muster für ilike */
  dateiLike: string;
  /** letzte klausurrelevante Folie */
  bisFolie: number;
  /** Titel der ersten nicht relevanten Folie: dort wird PDF-Text abgeschnitten (PDF-Text hat keine Foliennummern) */
  abFolieTitel: string;
  /** was wegfällt, in Worten */
  ohne: string;
  /** Themen, die vorher fertig wurden, werden einmal neu erstellt */
  seit: string;
  /** schöner Titel des Themas */
  titel: string;
  quelle: string;
};

export const STOFFGRENZEN: Stoffgrenze[] = [
  {
    datei: /Kapitel\s*36\s*Phillips/i,
    dateiLike: "%Kapitel36Phillips%",
    bisFolie: 22,
    abFolieTitel: "Beispiel: Disinflatorische Geldpolitik",
    ohne: "disinflatorische Geldpolitik mit adaptiven und rationalen Erwartungen, Kosten der Disinflation und die Empirie dazu (Folien 23–34)",
    seit: "2026-12-11T15:00:00Z",
    titel: "Kapitel 36 – Phillips-Kurve",
    quelle: "Vorlesung am 11.12.2026: nur bis Folie 22 gekommen",
  },
];

export function stoffgrenzeFuer(dateiname: string | null | undefined): Stoffgrenze | null {
  return (dateiname && STOFFGRENZEN.find((g) => g.datei.test(dateiname))) || null;
}

/** Text nur bis zur Grenze: PPTX-Text hat Folienmarken („--- Folie 23 ---“), PDF-Text wird am Titel der ersten nicht relevanten Folie abgeschnitten. */
export function textBisGrenze(dateiname: string | null | undefined, text: string): string {
  const g = stoffgrenzeFuer(dateiname);
  if (!g) return text;
  const marke = text.indexOf(`--- Folie ${g.bisFolie + 1} ---`);
  if (marke >= 0) return text.slice(0, marke);
  const titel = text.indexOf(g.abFolieTitel);
  return titel >= 0 ? text.slice(0, titel) : text;
}

/** Hinweis für den Lernlauf (wird an die Klausur-Infos des Kurses gehängt) */
export function grenzHinweis(dateiname: string | null | undefined): string | null {
  const g = stoffgrenzeFuer(dateiname);
  if (!g) return null;
  return (
    `WICHTIG für diese Vorlesung: Klausurrelevant sind nur die Folien 1–${g.bisFolie}. ` +
    `Nicht klausurrelevant sind ${g.ohne}. Dazu keine Zusammenfassung, keine Fragen und keine Aufgaben, auch nicht aus Altklausuren oder Zusatzmaterial. ` +
    `Weise ganz oben in der Zusammenfassung in einem kurzen Satz darauf hin, dass nur die Folien 1–${g.bisFolie} klausurrelevant sind.`
  );
}

/** Klausur-Infos des Kurses plus Hinweis zur Stoffgrenze der Datei */
export function klausurInfoMitGrenze(klausurInfo: string | null | undefined, dateiname: string | null | undefined): string {
  return [klausurInfo?.trim(), grenzHinweis(dateiname)].filter(Boolean).join("\n\n");
}
