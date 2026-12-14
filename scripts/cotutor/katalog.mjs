// CoTutor (digitales Tutorensystem Bildungspsychologie, Lehrstuhl Münzer) als Lernthemen aufbereiten.
// Reine Funktion ohne Imports: läuft in Node (Tests, JSON fürs Repo) und im Browser (SQL für Supabase).
// Eingabe: Export aus dem CoTutor { wdh: [{id, kap, f, o: [[text, richtig, erklaerung]]}], vst: [{url, mod, pd}] }.

/** Vorlesungen (Lernthemen) des Kurses BW 1 */
export const COTUTOR_VL = {
  3: { id: "d12f12ac-6ede-4403-9a58-2af42f3739b3", titel: "VL 03 – Informationsverarbeitung I" },
  4: { id: "ed612238-6c41-4656-852c-d9bb171017e0", titel: "VL 04 – Informationsverarbeitung II – Fertigkeitserwerb" },
  5: { id: "dce94db7-9c8a-42f2-9d87-97ac735f3493", titel: "VL 05 – Fertigkeitserwerb, Expertise und Statistik" },
  7: { id: "ff687aca-0e60-4c48-a95c-f17a15ae0d77", titel: "VL 07 – Inter-individuelle Unterschiede I" },
  8: { id: "ec7a2e82-fe90-42c4-9771-809e3796a0f5", titel: "VL 08 – Inter-individuelle Unterschiede II: Intelligenz, Hochbegabung, …" },
  9: { id: "4c93aa2a-c2cd-48ee-bce7-3f4631b7c8b4", titel: "VL 09 – Lehrmethoden und Unterrichtsgestaltung" },
  10: { id: "c0936484-1ec3-470f-937c-fa39e10a9f06", titel: "VL 10 – Unterrichtsqualität" },
  11: { id: "ff0df19f-f0ff-4a35-9218-3f8305fdc42e", titel: "VL 11 – Unterrichtsqualität II & Kompetenzen von Lehrenden I" },
  12: { id: "b62f5367-0d67-4c9f-81b5-50979ce1f640", titel: "VL 12 – Kompetenzen von Lehrenden" },
  13: { id: "82fb478c-0b05-4285-b54e-9d46f0f9a7df", titel: "VL 13 – Schulsystem 1 V" },
  14: { id: "b8b6fa0d-e273-4603-8ed1-56cbd0a97aa7", titel: "VL 14 – Schulsystem 2: Bildungssystem, Verteilungseffekte, Vergleichsstudien" },
};

/** Kapitel im Wiederholmodus (Nummer im CoTutor) → Name, Vorlesung, Sonderregeln je Frage */
export const COTUTOR_KAPITEL = [
  { kap: 2, name: "Informationsverarbeitung: Einführung", vl: 3 },
  { kap: 3, name: "Informationsverarbeitungsprozess", vl: 4 },
  { kap: 4, name: "Unterteilung des Langzeitgedächtnisses", vl: 4 },
  { kap: 5, name: "Kategorien, Konzepte, Schemata", vl: 4 },
  { kap: 6, name: "Langzeitgedächtnisprozesse", vl: 4 },
  { kap: 7, name: "Erwerb kognitiver Fertigkeiten", vl: 4, sonst: [[/power law|phase|automatis|deliberate|expert/i, 5]] },
  { kap: 8, name: "Expertise", vl: 5, sonst: [[/begabung|intelligenz/i, 8]] },
  { kap: 9, name: "Intelligenz", vl: 7, sonst: [[/modell|struktur|gardner|hochbegab|begabung|g-faktor|generalfaktor|thurstone|cattell|carroll|konstruktvalid|multiple intell/i, 8]] },
  { kap: 10, name: "Unterrichtsmethoden", vl: 9 },
  { kap: 11, name: "Unterrichtsqualität", vl: 10, sonst: [[/prozess-produkt|visible learning|hattie|effektst|weinert|meta-analy/i, 11]] },
  { kap: 12, name: "Kompetenzen von Lehrenden", vl: 12 },
  { kap: 13, name: "Schule und Schulsystem", vl: 13 },
  { kap: 14, name: "Nutzung und Qualität des Schulsystems", vl: 14 },
];

/** Lerndialoge (Verständnismodus): Modul → Name und Vorlesung je Seite (Reihenfolge wie im CoTutor) */
export const COTUTOR_DIALOGE = [
  {
    mod: 16, name: "Informationsverarbeitung",
    seiten: [
      ["Vorbereitung des Lernens", 3], ["Begriffe, Kategorien, Schemata", 3], ["Deklaratives und prozedurales Wissen", 3],
      ["Wahrnehmen und die Rolle des Langzeitgedächtnisses", 3], ["Aufmerksamkeit", 4], ["Das Arbeitsgedächtnis", 4],
      ["Zusammenarbeit von Arbeitsgedächtnis und Langzeitgedächtnis", 4], ["Langzeitgedächtnis: Unterteilungen", 4],
      ["Das deklarative Gedächtnis", 4], ["Das nicht-deklarative Gedächtnis", 4], ["Entwicklung von Kategorien / Konzepten / Schemata", 4],
      ["Langzeitgedächtnisprozesse", 4], ["Kognitive Fertigkeiten als Regeln", 4], ["Erwerb kognitiver Fertigkeiten", 5], ["Lernbilanz Informationsverarbeitung", 4],
    ],
  },
  {
    mod: 8, name: "Expertise",
    seiten: [
      ["Vorbereitung des Lernens", 5], ["Problemlösestrategien und mentale Repräsentationen von Expert*innen", 5], ["Expertiseforschung: Herausforderungen", 5],
      ["Perzeptuell-psychomotorische Fähigkeiten", 5], ["Erwerb von Expertise", 5], ["Begabung? Expertise", 8], ["Schlussfolgerungen aus der Expertiseforschung", 5], ["Lernbilanz Expertise", 5],
    ],
  },
  {
    mod: 9, name: "Intelligenz",
    seiten: [
      ["Vorbereitung des Lernens", 7], ["Definition und Operationalisierung", 7], ["Der g-Faktor", 8], ["Intelligenzmodelle", 8], ["Intelligenz messen", 7],
      ["Interpretation von Intelligenzwerten", 7], ["Validität (Gültigkeit) von Intelligenz", 8], ["Verändert sich Intelligenz?", 7], ["Lernbilanz Intelligenz", 7],
    ],
  },
  {
    mod: 11, name: "Unterrichtsqualität",
    seiten: [
      ["Vorbereitung des Lernens", 10], ["Angebots-Nutzungs-Modell Teil 1", 10], ["Angebots-Nutzungs-Modell Teil 2", 10], ["Qualitätsmerkmale des Unterrichts", 10],
      ["Klassenführung", 10], ["Klarheit und Strukturiertheit", 10], ["Lernförderliches Klima (Fehlerkultur Teil 1)", 10], ["Lernförderliches Klima (Fehlerkultur Teil 2)", 10],
      ["Lernförderliches Klima (Wartezeit)", 10], ["Lernförderliches Klima (Leistungsangst)", 10], ["Prozess-Produkt-Paradigma", 11], ["Lernen sichtbar machen", 11], ["Lernbilanz Unterrichtsqualität", 10],
    ],
  },
  {
    mod: 12, name: "Kompetenzen von Lehrenden",
    seiten: [
      ["Vorbereitung des Lernens", 12], ["Paradigmen der Lehrkräfteforschung", 12], ["Arbeitsbezogenes Erleben und Verhalten 1", 12], ["Arbeitsbezogenes Erleben und Verhalten 2", 12],
      ["Expertise von Lehrkräften", 12], ["Die COACTIV-Studie", 12], ["Lernbilanz Kompetenzen von Lehrenden", 12],
    ],
  },
];

/** Text aus dem CoTutor-Format {p: [{t}|{h}]} (h = kursiv, meist ein verschlucktes Gender-Sternchen) */
export function ctText(x) {
  if (!x) return "";
  if (Array.isArray(x)) return x.map(ctText).join("\n");
  return (x.p ?? []).map((s) => (s.t !== undefined ? s.t : s.h !== undefined ? `*${s.h}*` : "")).join("").trim();
}

const sauber = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

/** Wiederhol-Frage: Antwort-Pool in Varianten mit höchstens `max` Optionen aufteilen (richtige und falsche gleichmäßig verteilt) */
export function varianten(o, max = 6) {
  if (o.length <= max) return [o];
  const n = Math.ceil(o.length / max);
  const r = o.filter((x) => x[1]);
  const f = o.filter((x) => !x[1]);
  const teile = Array.from({ length: n }, () => []);
  r.forEach((x, i) => teile[i % n].push(x));
  f.forEach((x, i) => teile[(n - 1 - (i % n))].push(x));
  return teile.filter((t) => t.length);
}

export function vlFuer(k, text) {
  for (const [re, vl] of k.sonst ?? []) if (re.test(text)) return vl;
  return k.vl;
}

/** Katalog-Einträge (wie Altklausur-Aufgaben) für ein Wiederhol-Kapitel */
export function wdhKatalog(fragen, k) {
  const out = [];
  for (const q of fragen.filter((x) => x.kap === k.kap)) {
    const vl = COTUTOR_VL[vlFuer(k, `${q.f} ${q.o.map((o) => o[0]).join(" ")}`)];
    const teile = varianten(q.o);
    teile.forEach((teil, i) => {
      const richtig = teil.filter((o) => o[1]).map((o) => sauber(o[0]));
      out.push({
        frage: q.f.trim(),
        antwort: richtig.length
          ? `Richtig ${richtig.length === 1 ? "ist" : "sind"}: ${richtig.map((t) => `„${t}“`).join(" · ")}`
          : "Keine der Aussagen trifft zu.",
        afb: 2,
        quelle: `CoTutor · ${k.name}${teile.length > 1 ? ` (Variante ${i + 1}/${teile.length})` : ""}`,
        vorlesung: vl.titel,
        stelle_thema: vl.id,
        optionen: teil.map((o) => ({ text: sauber(o[0]), richtig: !!o[1], ...(o[2] ? { erklaerung: o[2].trim() } : {}) })),
        cotutor: q.id,
      });
    });
  }
  return out;
}

/** Katalog-Einträge aus einem Lerndialog: Ja/Nein- und Auswahlfragen mit Rückmeldung, Freitext mit Musterlösung */
export function dialogKatalog(seiten, d) {
  const out = [];
  seiten.forEach((seite, si) => {
    const [titel, vlNr] = d.seiten[si] ?? [`Seite ${si + 1}`, d.seiten[0]?.[1] ?? 3];
    const vl = COTUTOR_VL[vlNr];
    const bloecke = seite.block ?? [];
    let kontext = [];
    for (let i = 0; i < bloecke.length; i++) {
      const b = bloecke[i];
      if (b.p) {
        kontext.push(ctText(b));
        continue;
      }
      const frage = kontext.filter(Boolean).slice(-2).join("\n\n");
      const basis = { afb: 2, quelle: `CoTutor-Lerndialog · ${d.name} · ${titel}`, vorlesung: vl.titel, stelle_thema: vl.id };
      if (b.choices && b.choices.some((c) => c.isTrue || c.isFalse) && !b.choices.some((c) => /_meta_/.test(c.id ?? ""))) {
        const optionen = b.choices.map((c) => ({ text: sauber(ctText(c)), richtig: !!c.isTrue, ...(c.action ? { erklaerung: ctText(c.action) } : {}) }));
        const rk = b.choices.find((c) => c.isTrue);
        if (frage && optionen.length >= 2)
          out.push({ frage, antwort: rk?.action ? ctText(rk.action) : `Richtig: ${optionen.filter((o) => o.richtig).map((o) => o.text).join(" · ")}`, ...basis, optionen, cotutor: b.choices[0].id });
      } else if (b.textarea && !/_meta_/.test(b.textarea.id ?? "")) {
        const muster = bloecke[i + 1]?.p ? ctText(bloecke[i + 1]) : "";
        const m = muster.match(/Musterl(?:ö|oe)sung:?\s*([\s\S]*?)(?:\s*Gemessen an der Musterl(?:ö|oe)sung[\s\S]*)?$/i);
        if (frage && m && m[1].trim().length > 20) {
          out.push({ frage, antwort: m[1].trim(), ...basis, afb: 3, cotutor: b.textarea.id });
          i++; // Musterlösung nicht als Kontext für die nächste Frage
        }
      }
      kontext = [];
    }
  });
  return out;
}

/** Alle Lernthemen aus dem Export */
export function cotutorThemen(daten) {
  const themen = [];
  for (const k of COTUTOR_KAPITEL) {
    const katalog = wdhKatalog(daten.wdh, k);
    if (katalog.length) themen.push({ schluessel: `cotutor:wdh:${k.kap}`, titel: `CoTutor · ${k.name}`, katalog, fragen: daten.wdh.filter((q) => q.kap === k.kap).length });
  }
  for (const d of COTUTOR_DIALOGE) {
    const seiten = daten.vst.filter((s) => s.mod === d.mod).map((s) => s.pd);
    const katalog = dialogKatalog(seiten, d);
    if (katalog.length) themen.push({ schluessel: `cotutor:dialog:${d.mod}`, titel: `CoTutor-Lerndialog · ${d.name}`, katalog, fragen: katalog.length });
  }
  return themen;
}

/** Kurzer Überblick im Stil der Altklausur-Zusammenfassungen */
export function zusammenfassung(t) {
  const proVl = new Map();
  for (const f of t.katalog) proVl.set(f.vorlesung, (proVl.get(f.vorlesung) ?? 0) + 1);
  const dialog = t.schluessel.includes("dialog");
  return [
    `> **Klausurfokus:** ${dialog ? "Lerndialog aus dem CoTutor (Verständnismodus): Aussagen prüfen, Begriffe zuordnen, Freitext mit Musterlösung." : "Fragen aus dem CoTutor, dem digitalen Tutor des Lehrstuhls Münzer (Wiederholmodus). Jede Frage hat mehrere richtige und plausibel-falsche Antworten, zu jeder falschen gibt es eine Erklärung."} Laut README ist die Klausur ähnlich aufgebaut (Verständnisfragen mit Antwortoptionen), deshalb zählt der CoTutor hier wie eine Altklausur.`,
    "",
    "## Themen",
    "",
    "| Vorlesung | Fragen |",
    "|---|---|",
    ...[...proVl.entries()].map(([vl, n]) => `| ${vl} | ${n} |`),
    "",
    "## So holst du hier Punkte",
    "",
    "- Jede Antwortoption einzeln prüfen: Oft sind mehrere richtig, und die falschen klingen plausibel.",
    "- Bei falschen Optionen die Erklärung lesen. Genau diese Begründungen fragt die Klausur ab.",
  ].join("\n");
}

/** Klartext aller Fragen (für Volltextsuche und Anzeige als Datei) */
export function klartext(t) {
  return [
    t.titel,
    "",
    ...t.katalog.map((f, i) =>
      [
        `${i + 1}. ${f.frage}`,
        ...(f.optionen ?? []).map((o) => `   [${o.richtig ? "x" : " "}] ${o.text}${o.erklaerung && !o.richtig ? `\n       Erklärung: ${o.erklaerung}` : ""}`),
        ...(f.optionen ? [] : [`   Musterlösung: ${f.antwort}`]),
        "",
      ].join("\n"),
    ),
  ].join("\n");
}

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const dollar = (s) => {
  let tag = "ct";
  while (String(s).includes(`$${tag}$`)) tag += "x";
  return `$${tag}$${s}$${tag}$`;
};

/** SQL: Materialien (ohne Datei, Inhalt als Text) + Lernthemen als Altklausur, mehrfach ausführbar (katalog_anzahl rechnet die DB selbst) */
export function cotutorSql(daten, { kursId, userId, klausurAm, stand }) {
  const themen = cotutorThemen(daten);
  const teile = ["begin;"];
  for (const t of themen) {
    const text = klartext(t);
    teile.push(
      `insert into public.materials (user_id, course_id, ilias_id, version, ordner, dateiname, groesse, storage_path, inhalt, links_gescannt)
values (${q(userId)}, ${q(kursId)}, ${q(t.schluessel)}, ${q(stand)}, 'CoTutor', ${q(`${t.titel.replace(/ · /, " – ")}.txt`)}, ${text.length}, '', ${dollar(text)}, true)
on conflict (user_id, ilias_id) do update set version = excluded.version, dateiname = excluded.dateiname, groesse = excluded.groesse, inhalt = excluded.inhalt, updated_at = now();`,
      `insert into public.lernthemen (user_id, material_id, course_id, titel, status, art, klausur_am, zusammenfassung, katalog, aufgaben, fertig_at, glossar_at, grafik_at, karten_at)
select ${q(userId)}, m.id, ${q(kursId)}, ${q(t.titel)}, 'fertig', 'altklausur', ${q(klausurAm)}, ${dollar(zusammenfassung(t))}, ${dollar(JSON.stringify(t.katalog))}::jsonb, '[]'::jsonb, now(), now(), now(), now()
from public.materials m where m.user_id = ${q(userId)} and m.ilias_id = ${q(t.schluessel)}
on conflict (user_id, material_id) do update set titel = excluded.titel, status = 'fertig', art = 'altklausur', zusammenfassung = excluded.zusammenfassung, katalog = excluded.katalog, fertig_at = now();`,
    );
  }
  teile.push("commit;");
  teile.push(`select count(*) as cotutor_themen, sum(katalog_anzahl) as fragen from public.lernthemen where user_id = ${q(userId)} and titel like 'CoTutor%';`);
  return teile.join("\n\n");
}
