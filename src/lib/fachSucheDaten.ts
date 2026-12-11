import type { SupabaseClient } from "@supabase/supabase-js";
import type { Fach } from "@/lib/gliederung";
import { ladeGlossar } from "@/lib/glossarDaten";
import { kurz } from "@/lib/farben";
import { schoenerTitel, type Aufgabe, type KatalogFrage } from "@/lib/lernen";
import { istUebungsTitel } from "@/lib/altklausur";
import { pruefeFormeln } from "@/lib/formeln";
import { festesFach } from "@/lib/festeKlausuren";
import { ausschnitt, fundstellen, fundwort, klartext, passt, woerter, type Treffer } from "@/lib/fachSuche";

type Thema = {
  id: string;
  titel: string;
  art: string | null;
  course_id: string;
  zusammenfassung: string | null;
  katalog: KatalogFrage[] | null;
  aufgaben: Aufgabe[] | null;
  karten: { vorne: string; hinten: string }[] | null;
};

/** % und _ sind in ilike Platzhalter */
const ilike = (w: string) => `%${w.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;

/** Alles im Fach durchsuchen. Jedes Suchwort muss vorkommen (ohne Groß/Klein, ä = a). */
export async function fachDurchsuchen(supabase: SupabaseClient, fach: Fach, frage: string): Promise<Treffer[]> {
  const w = woerter(frage);
  if (!w.length) return [];
  // fürs Vorfiltern der Dateien in der Datenbank: das längste Wort, wie eingegeben (Groß/Klein egal)
  const roh = frage
    .normalize("NFC")
    .split(/\s+/)
    .filter((x) => x.length >= 2)
    .sort((a, b) => b.length - a.length)[0];
  const [themenRes, kurseRes, glossar, eigeneRes, inhaltRes, namenRes] = await Promise.all([
    supabase.from("lernthemen").select("id, titel, art, course_id, zusammenfassung, katalog, aufgaben, karten").in("course_id", fach.kursIds).eq("status", "fertig").limit(500),
    supabase.from("courses").select("id, formeln").in("id", fach.kursIds),
    ladeGlossar(supabase).catch(() => []),
    supabase.from("eigene_karten").select("vorne, hinten").in("course_id", fach.kursIds).limit(2000),
    // Dateitexte sind groß: nur passende Dateien laden, und erst ab 3 Buchstaben
    roh.length >= 3
      ? supabase.from("materials").select("id, course_id, ordner, dateiname, inhalt").in("course_id", fach.kursIds).ilike("inhalt", ilike(roh)).limit(300)
      : Promise.resolve({ data: [] }),
    supabase.from("materials").select("id, course_id, ordner, dateiname").in("course_id", fach.kursIds).ilike("dateiname", ilike(roh)).limit(300),
  ]);
  const themen = (themenRes.data ?? []) as Thema[];
  const out: Treffer[] = [];
  const enc = encodeURIComponent;

  for (const t of themen) {
    const titel = schoenerTitel(t.titel, t.zusammenfassung);
    if (t.art === "altklausur") {
      const uebung = istUebungsTitel(t.titel);
      (t.katalog ?? []).forEach((f) => {
        if (!passt(`${f.frage} ${f.antwort} ${(f.schritte ?? []).join(" ")}`, w)) return;
        out.push({
          art: "altklausur",
          titel: klartext(f.frage).slice(0, 140),
          ausschnitt: ausschnitt(passt(f.frage, w) ? f.frage : `${f.frage} ${f.antwort}`, w),
          antwort: [f.antwort, ...(f.schritte ?? []).map((s, i) => `${i + 1}. ${s}`)].join("\n\n"),
          quelle: f.quelle ?? titel,
          href: `/lernen/altklausuren?kurs=${t.course_id}&termin=${t.id}${uebung ? "&art=uebung" : ""}`,
        });
      });
      continue;
    }
    if (t.zusammenfassung && passt(t.zusammenfassung, w)) {
      const wort = fundwort(t.zusammenfassung, w);
      out.push({
        art: "zusammenfassung",
        titel,
        ausschnitt: ausschnitt(t.zusammenfassung, w),
        anzahl: fundstellen(klartext(t.zusammenfassung), w),
        href: `/lernen/${t.id}?tab=zusammenfassung${wort ? `#:~:text=${enc(wort)}` : ""}`,
      });
    }
    (t.katalog ?? []).forEach((f) => {
      if (!passt(`${f.frage} ${f.antwort}`, w)) return;
      out.push({ art: "frage", titel: klartext(f.frage).slice(0, 140), ausschnitt: ausschnitt(passt(f.frage, w) ? f.frage : `${f.frage} ${f.antwort}`, w), antwort: f.antwort, quelle: titel, href: `/lernen/${t.id}?tab=katalog` });
    });
    (t.aufgaben ?? []).forEach((a) => {
      if (!passt(`${a.aufgabe} ${a.loesung}`, w)) return;
      out.push({ art: "frage", titel: klartext(a.aufgabe).slice(0, 140), ausschnitt: ausschnitt(passt(a.aufgabe, w) ? a.aufgabe : `${a.aufgabe} ${a.loesung}`, w), antwort: a.loesung, quelle: `${titel} · Übungsaufgabe`, href: `/lernen/${t.id}?tab=aufgaben` });
    });
    (Array.isArray(t.karten) ? t.karten : []).forEach((k) => {
      if (!passt(`${k.vorne} ${k.hinten}`, w)) return;
      out.push({ art: "karte", titel: klartext(k.vorne).slice(0, 140), ausschnitt: ausschnitt(`${k.vorne} ${k.hinten}`, w), antwort: k.hinten, quelle: titel, href: `/lernen/karteikarten?fach=${fach.id}` });
    });
  }

  // feste Probeklausuren des Fachs
  const fest = festesFach(fach.name);
  for (const k of fest?.klausuren ?? []) {
    k.aufgaben.forEach((a, i) => {
      const optionen = (a.o ?? []).join(" ");
      if (!passt(`${a.t} ${a.f} ${optionen} ${a.e}`, w)) return;
      const richtig = a.o ? (Array.isArray(a.r) ? a.r : [a.r ?? -1]).map((r) => a.o![r]).filter(Boolean) : [];
      out.push({
        art: "probeklausur",
        titel: klartext(a.f).slice(0, 140),
        ausschnitt: ausschnitt(passt(a.f, w) ? a.f : `${a.f} ${optionen} ${a.e}`, w),
        antwort: [richtig.length ? `**Richtig:** ${richtig.join("; ")}` : a.z !== undefined ? `**Ergebnis:** ${String(a.z).replace(".", ",")}` : "", a.e].filter(Boolean).join("\n\n"),
        quelle: `${k.titel}, Aufgabe ${i + 1} · ${a.t}`,
        href: `/lernen/probeklausur?kurs=${fach.id}&nr=${k.nr}`,
      });
    });
  }

  // Formelsammlung
  const sammlung = (kurseRes.data ?? []).map((k) => pruefeFormeln(k.formeln)).find(Boolean);
  for (const g of sammlung?.gruppen ?? [])
    for (const f of g.formeln) {
      const text = `${f.name} ${g.titel} ${f.zeichen ?? ""} ${f.wann ?? ""} ${f.falle ?? ""}`;
      if (!passt(text, w)) continue;
      out.push({ art: "formel", titel: f.name, ausschnitt: ausschnitt(text, w), antwort: `$$${f.formel}$$`, quelle: g.titel, href: `/lernen/formeln?kurs=${fach.id}&q=${enc(f.name)}` });
    }

  // Fachbegriffe dieses Fachs
  const kuerzel = kurz(fach.name);
  for (const e of glossar) {
    if (!e.faecher.some((x) => x.fach === kuerzel)) continue;
    const text = `${e.begriff} ${e.synonyme.join(" ")} ${e.kurz} ${e.definition}`;
    if (!passt(text, w)) continue;
    out.push({ art: "begriff", titel: e.begriff, ausschnitt: ausschnitt(passt(`${e.begriff} ${e.kurz}`, w) ? e.kurz : e.definition, w), href: `/lernen/glossar/${e.slug}` });
  }

  // eigene Karteikarten
  for (const k of (eigeneRes.data ?? []) as { vorne: string; hinten: string }[]) {
    if (!passt(`${k.vorne} ${k.hinten}`, w)) continue;
    out.push({ art: "karte", titel: klartext(k.vorne).slice(0, 140), ausschnitt: ausschnitt(`${k.vorne} ${k.hinten}`, w), antwort: k.hinten, quelle: "Eigene Karte", href: `/lernen/karteikarten?fach=${fach.id}` });
  }

  // Original-Dateien: Treffer im Text oder im Dateinamen
  const dateien = new Map<string, { course_id: string; ordner: string | null; dateiname: string; inhalt?: string | null }>();
  for (const m of (namenRes.data ?? []) as { id: string; course_id: string; ordner: string | null; dateiname: string }[]) dateien.set(m.id, m);
  for (const m of (inhaltRes.data ?? []) as { id: string; course_id: string; ordner: string | null; dateiname: string; inhalt: string | null }[]) dateien.set(m.id, m);
  for (const m of dateien.values()) {
    const name = `${m.ordner ? `${m.ordner}/` : ""}${m.dateiname}`;
    const imText = !!m.inhalt && passt(m.inhalt, w);
    if (!imText && !passt(name, w)) continue;
    out.push({
      art: "datei",
      titel: m.dateiname,
      ausschnitt: imText ? ausschnitt(m.inhalt!, w) : "",
      anzahl: imText ? fundstellen(m.inhalt!, w) : undefined,
      quelle: m.ordner ?? undefined,
      href: `/material/${m.course_id}?q=${enc(frage.trim())}`,
    });
  }

  // innerhalb einer Art: Zusammenfassungen und Dateien mit den meisten Fundstellen zuerst
  return out.sort((a, b) => (b.anzahl ?? 0) - (a.anzahl ?? 0));
}
