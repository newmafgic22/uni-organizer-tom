// Altklausuren: Klausur- und Lösungsdateien eines Termins zusammenfassen, als Lernthema einreihen
// und die Aufgaben später den Vorlesungen zuordnen ("Wo steht das?", Üben nach Thema).

export type Datei = { id: string; ordner: string | null; dateiname: string; hat_text?: boolean | null };

/**
 * Literatur und Zusatzmaterial sind keine Klausuren. Ausnahme: Ordner wie „Zusatzmaterial & Altklausuren“ (QM),
 * dort liegen wirklich Altklausuren.
 */
export const istNebenmaterial = (pfad: string) =>
  /nicht[ _-]*klausurrelevant|literatur/i.test(pfad) || (/zusatzmaterial/i.test(pfad) && !/altklausur/i.test(pfad));

/**
 * CoTutor (digitaler Tutor Bildungspsychologie): Fragen liegen als Material ohne Datei vor (ilias_id "cotutor:…", Ordner „CoTutor“)
 * und zählen als Altklausur. Sie dürfen beim Aufräumen nicht als „keine Klausur“ entfernt werden.
 */
export const istCotutor = (m: { ordner?: string | null; ilias_id?: string | null }) => /^cotutor:/i.test(m.ilias_id ?? "") || m.ordner === "CoTutor";

/**
 * Wie stark zählt eine Altklausur-Aufgabe für „Was kommt wie oft dran?“ (Themengewichtung)?
 * CoTutor (Tom 14.12.): nur der Wiederholmodus zählt, jede Frage einmal (aufgeteilte Varianten je 1/n);
 * die Lerndialoge bleiben zum Üben drin, bestimmen aber nicht die Gewichtung.
 */
export function haeufigkeitsAnteil(f: { quelle?: string | null }) {
  const q = f.quelle ?? "";
  if (/^CoTutor-Lerndialog/i.test(q)) return 0;
  const v = /^CoTutor ·.*\(Variante \d+\/(\d+)\)\s*$/.exec(q);
  return v ? 1 / Number(v[1]) : 1;
}

/**
 * Vorlesungsfolien „Fragen zur Klausur“ (z. B. „GWP_HWS_2026_12_Fragen_zur_Klausur.pdf“, letzte WiPäd-Vorlesung):
 * keine Klausur, sondern eine normale Vorlesung (Tom 20.12.2026).
 */
export const istKlausurFragenFolie = (dateiname: string) => /fragen[ _-]*zur[ _-]*klausur/i.test(dateiname);

/** Titel der Vorlesung für solche Folien: "GWP_HWS_2026_12_Fragen_zur_Klausur.pdf" → "GWP 12 Fragen zur Klausur" */
export function klausurFragenTitel(dateiname: string) {
  const s = dateiname.replace(/\.pdf$/i, "").replace(/^file_\d+_\d+_/, "");
  const kurs = s.match(/^[A-Za-zÄÖÜäöü]{2,5}/)?.[0];
  const nr = s.replace(/(?:19|20)\d{2}/g, "").match(/(?:^|[_ -])(\d{1,2})(?=[_ -])/)?.[1];
  return [kurs && nr ? `${kurs.toUpperCase()} ${nr.padStart(2, "0")}` : null, "Fragen zur Klausur"].filter(Boolean).join(" ");
}

/** Ist das eine Altklausur (oder ihre Lösung)? Probeklausuren zählen mit, Infoblätter zur Klausur nicht. */
export const istAltklausur = (m: { ordner: string | null; dateiname: string }) =>
  /klausur|exam|altklaus/i.test(`${m.ordner ?? ""} ${m.dateiname}`) &&
  !istKlausurFragenFolie(m.dateiname) &&
  /\.pdf$/i.test(m.dateiname) &&
  !/deckblatt|zul[aä]ssig|taschenrechner|informationen zur klausur|hinweis|anmeldung|\.zip$/i.test(`${m.ordner ?? ""} ${m.dateiname}`) &&
  // „Zusatzmaterial (Literatur usw. - nicht klausurrelevant)“ ist Literatur, keine Klausur
  !istNebenmaterial(`${m.ordner ?? ""} ${m.dateiname}`) &&
  !/^uebung|^übung/i.test(m.dateiname) &&
  !istSammeldatei(m.dateiname) &&
  uebungsNr(m.dateiname) === null;

/**
 * Eine PDF mit allen alten Klausuren hintereinander ("AlleAltenKlausurenInEinerDatei…") ist keine einzelne Klausur.
 * Ihre Termine stehen als eigene Material-Einträge daneben (gleiche PDF, ilias_id "<datei>#<Marke>", Marke = Datum im Kopf der Klausur);
 * der Lernlauf schneidet dann nur die Seiten dieses Termins aus.
 */
export const istSammeldatei = (dateiname: string) => /alle.*in[ _-]*einer[ _-]*datei|sammeldatei/i.test(dateiname);

/** Marke eines Termins aus einer Sammeldatei: "ilias123#17.12.2020" → "17.12.2020" */
export const ausschnittMarke = (iliasId: string | null | undefined) => (iliasId?.includes("#") ? iliasId.slice(iliasId.indexOf("#") + 1) : null);

/**
 * Seiten eines Termins in einer Sammeldatei finden (Seitenzahlen ab 1).
 * Jede Klausur (und jede Lösung) beginnt mit einer Kopfseite, auf der ihre Marke steht; sie reicht bis vor die nächste Kopfseite.
 * Der erste Abschnitt mit unserer Marke ist die Klausur, weitere sind die Lösung.
 */
export function ausschnittSeiten(seiten: string[], marke: string, alle: string[]): { klausur: number[]; loesung: number[] } {
  const hat = (text: string, m: string) => new RegExp(`(?<!\\d)${m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\d)`).test(text);
  const marken = [...new Set([marke, ...alle])];
  const koepfe = seiten.map((t, i) => (marken.some((m) => hat(t, m)) ? i : -1)).filter((i) => i >= 0);
  const abschnitte: number[][] = [];
  koepfe.forEach((start, k) => {
    if (!hat(seiten[start], marke)) return;
    const ende = koepfe[k + 1] ?? seiten.length;
    abschnitte.push(Array.from({ length: ende - start }, (_, j) => start + j + 1));
  });
  return { klausur: abschnitte[0] ?? [], loesung: abschnitte.slice(1).flat() };
}

/** Nummer eines Übungsblatts: "GVWL Uebungsblatt 03.pdf" → 3, "GVWL_HWS26_Uebungsblatt08.pdf" → 8, "Ana26Uebung10Loesungen.pdf" → 10 */
export function uebungsNr(dateiname: string): number | null {
  const m = dateiname.match(/(?:ue|ü)bung(?:sblatt|sblaetter|sblätter)?[ _-]*0*(\d{1,2})(?!\d)/i);
  return m ? Number(m[1]) : null;
}

/** Ist das ein Übungsblatt (oder seine Lösung)? Wochenpläne u. Ä. haben keine Nummer und zählen nicht. */
export const istUebungsblatt = (m: { ordner: string | null; dateiname: string }) => /\.pdf$/i.test(m.dateiname) && uebungsNr(m.dateiname) !== null;

/** Übungsblätter werden wie Altklausuren aufbereitet (jede Aufgabe mit Lösungsweg) und am Titel erkannt. */
export const istUebungsTitel = (titel: string) => /^Übungsblatt\b/i.test(titel);

/** Lösung eines Übungsblatts: am Dateinamen oder am Ordner („Lösungsfolien“) erkennbar */
export const istUebungsLoesung = (m: { ordner: string | null; dateiname: string }) => istLoesung(m.dateiname) || /l(?:oe|ö)sung/i.test(m.ordner ?? "");

/** Gruppiert Übungsblätter nach Nummer. Hauptdatei ist das Aufgabenblatt, Lösungen sind Partner. */
export function uebungsTermine(dateien: Datei[]): Termin[] {
  const gruppen = new Map<number, Datei[]>();
  for (const d of dateien.filter(istUebungsblatt)) {
    const nr = uebungsNr(d.dateiname)!;
    gruppen.set(nr, [...(gruppen.get(nr) ?? []), d]);
  }
  return [...gruppen.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([nr, l]) => {
      const sortiert = [...l].sort((a, b) => Number(istUebungsLoesung(a)) - Number(istUebungsLoesung(b)));
      return { schluessel: `uebungsblatt_${nr}`, titel: `Übungsblatt ${String(nr).padStart(2, "0")}`, haupt: sortiert[0], partner: sortiert.slice(1) };
    });
}

const LOESUNG = /[_ -]?(?:musterl(?:oe|ö)sung(?:en)?|l(?:oe|ö)sung(?:en)?|solution|lsg)s?\b/i;

/** Schlüssel eines Klausurtermins: "Klausur_GVWL_2019_T1_A.pdf" und "…_T1_Musterloesung.pdf" → "klausur_gvwl_2019_t1" */
export function terminSchluessel(dateiname: string) {
  return dateiname
    .replace(/\.pdf$/i, "")
    .replace(LOESUNG, "")
    .replace(/[_ -](?:A|Aufgaben|Fragen)$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

export const istLoesung = (dateiname: string) => LOESUNG.test(dateiname.replace(/\.pdf$/i, ""));

export type Termin = { schluessel: string; titel: string; haupt: Datei; partner: Datei[] };

/** Gruppiert Altklausur-Dateien nach Termin. Hauptdatei ist die Lösung (enthält meist auch die Aufgaben), sonst die Klausur. */
export function altklausurTermine(dateien: Datei[]): Termin[] {
  const gruppen = new Map<string, Datei[]>();
  for (const d of dateien.filter(istAltklausur)) {
    const k = terminSchluessel(d.dateiname);
    gruppen.set(k, [...(gruppen.get(k) ?? []), d]);
  }
  return [...gruppen.entries()]
    .map(([schluessel, l]) => {
      const sortiert = [...l].sort((a, b) => Number(istLoesung(b.dateiname)) - Number(istLoesung(a.dateiname)));
      return { schluessel, titel: altklausurTitel(sortiert[0].dateiname), haupt: sortiert[0], partner: sortiert.slice(1) };
    })
    .sort((a, b) => b.titel.localeCompare(a.titel, "de", { numeric: true }));
}

/** "Klausur_GVWL_2019_T1_Musterloesung.pdf" → "Altklausur 2019 T1", "FiMa_2024_2_Loesung.pdf" → "Altklausur 2024 (2)" */
export function altklausurTitel(dateiname: string) {
  const s = dateiname.replace(/\.pdf$/i, "");
  const jahr = s.match(/(?:19|20)\d{2}/)?.[0];
  const t = s.match(/[_ -](T\d)(?![a-z0-9])/i)?.[1]?.toUpperCase();
  const nr = !t ? s.match(/(?:19|20)\d{2}[_ -](\d)(?!\d)/)?.[1] : undefined;
  if (/probe/i.test(s)) return "Probeklausur";
  // "QM Klausur HWS17_18__1_Lsg" → "Altklausur HWS 2017/18 (1)"
  const sem = s.match(/(?:^|[_ -])(H?WS)[ _-]?(\d{2})[_\/-](\d{2})(?:_+(\d))?(?!\d)/i);
  if (sem && !jahr) return `Altklausur ${sem[1].toUpperCase()} 20${sem[2]}/${sem[3]}${sem[4] ? ` (${sem[4]})` : ""}`;
  if (jahr) return `Altklausur ${jahr}${t ? ` ${t}` : nr ? ` (${nr})` : ""}`;
  return `Altklausur ${s.replace(/[_]+/g, " ").replace(LOESUNG, "").replace(/^Klausur\s*/i, "").trim()}`.slice(0, 60);
}

/**
 * Ordnet eine Aufgabe der passenden Vorlesung zu (für "Wo steht das?" und Üben nach Thema).
 * Der Lernlauf nennt einen Titel aus der Liste; hier wird er tolerant wiedergefunden (exakt, Nummer, Teilstring).
 */
export function vorlesungFinden(name: string | undefined, themen: { id: string; titel: string }[]) {
  if (!name) return undefined;
  const n = name.toLowerCase().trim();
  const exakt = themen.find((t) => t.titel.toLowerCase().trim() === n);
  if (exakt) return exakt.id;
  const nr = n.match(/^((?:vl|kapitel|foliensatz|übung|modul|woche)\s*\d+(?:\s*\(teil\s*\d\))?)/)?.[1];
  if (nr) {
    const t = themen.find((x) => x.titel.toLowerCase().startsWith(nr));
    if (t) return t.id;
  }
  return themen.find((t) => t.titel.toLowerCase().includes(n) || n.includes(t.titel.toLowerCase()))?.id;
}
