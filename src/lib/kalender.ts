// Reine Hilfen für die Kalender-Ansichten (Woche / Liste / Monat). Ohne Datenbank, gut testbar.

/** Viele Themen kurz zusammenfassen:
 *  ["Altklausur 1970", "Altklausur 2014 T1", …] → "7 Altklausuren",
 *  ["Kapitel 23", "Kapitel 24", "Kapitel 28"] → "Kapitel 23–28". Bis zwei Themen bleiben wie sie sind. */
export function kurzListe(titel: string[]): string {
  const u = [...new Set(titel)];
  if (u.length <= 2) return u.join(", ");
  const gruppen = new Map<string, string[]>();
  for (const t of u) {
    const key = t.match(/^(\p{L}+)\s+\d+/u)?.[1] ?? "";
    if (!gruppen.has(key)) gruppen.set(key, []);
    gruppen.get(key)!.push(t);
  }
  const teile: string[] = [];
  for (const [key, liste] of gruppen) {
    if (!key) teile.push(liste.length > 1 ? `${liste[0]} +${liste.length - 1}` : liste[0]);
    else if (liste.length === 1) teile.push(liste[0]);
    else if (/^Altklausur$/i.test(key)) teile.push(`${liste.length} Altklausuren`);
    else {
      const nr = (s: string) => s.match(/\d+/)![0];
      const a = nr(liste[0]);
      const b = nr(liste[liste.length - 1]);
      teile.push(a === b ? `${key} ${a}` : `${key} ${a}–${b}`);
    }
  }
  return teile.join(", ");
}

/** Überschneidende Kästen im Wochenraster nebeneinander legen.
 *  Gibt je Eintrag (gleiche Reihenfolge) die Spalte und die Anzahl Spalten seiner Gruppe zurück. */
export function spalten(zeiten: { von: number; bis: number }[]): { spalte: number; von: number }[] {
  const idx = zeiten.map((_, i) => i).sort((a, b) => zeiten[a].von - zeiten[b].von || zeiten[b].bis - zeiten[a].bis);
  const out: { spalte: number; von: number }[] = zeiten.map(() => ({ spalte: 0, von: 1 }));
  let gruppe: number[] = [];
  let gruppenEnde = -Infinity;
  let enden: number[] = [];
  const abschluss = () => gruppe.forEach((i) => (out[i].von = enden.length));
  for (const i of idx) {
    const z = zeiten[i];
    if (z.von >= gruppenEnde) {
      abschluss();
      gruppe = [];
      enden = [];
    }
    let s = enden.findIndex((e) => e <= z.von);
    if (s < 0) s = enden.length;
    enden[s] = z.bis;
    out[i].spalte = s;
    gruppe.push(i);
    gruppenEnde = Math.max(gruppenEnde, z.bis);
  }
  abschluss();
  return out;
}

const plus = (key: string, n: number) => {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Erster Tag des Monats von key, verschoben um n Monate ("2026-12-03", 1 → "2027-01-01") */
export function monatsStart(key: string, n = 0): string {
  const d = new Date(`${key.slice(0, 7)}-01T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}

/** Alle Tage des Monatsblatts (volle Wochen Mo–So), in dem der Monat von key liegt */
export function monatsTage(key: string): string[] {
  const erster = monatsStart(key);
  const wd = (new Date(`${erster}T12:00:00Z`).getUTCDay() + 6) % 7; // 0 = Mo
  const start = plus(erster, -wd);
  const naechster = monatsStart(key, 1);
  const tage: string[] = [];
  for (let d = start; d < naechster || tage.length % 7 !== 0; d = plus(d, 1)) tage.push(d);
  return tage;
}

/** Ganze Tage von a bis b (Tages-Schlüssel) */
export function tageBis(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
}

/** "heute", "morgen", "in 9 Tagen" */
export function inTagen(n: number): string {
  return n <= 0 ? "heute" : n === 1 ? "morgen" : `in ${n} Tagen`;
}
