"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { anzeigeName as kursName, kurzTitel, type KatalogFrage } from "@/lib/lernen";
import { ladeLetzte, ladeMitglieder } from "@/lib/gruppeDaten";
import { kurz } from "@/lib/farben";
import { letzteNachPerson } from "@/lib/gruppe";
import { ladeSpielstand } from "@/lib/spielDaten";
import {
  COUNTDOWN_MS,
  darfWeiter,
  eigenerStand,
  mcBewertung,
  punkteFuer,
  waehleFragen,
  type Bewertung,
  type Duell,
  type DuellAntwort,
  type DuellFrage,
} from "@/lib/duell";

type Db = Awaited<ReturnType<typeof requireUser>>["supabase"];

// ---------- "Weiß Fynn das?" ----------

export type PartnerInfo = { name: string; bewertung: string; am: string };

/** Letzte Bewertung der anderen Gruppenmitglieder zu allen Fragen eines Themas: "art|nr" → Liste */
export async function partnerStand(themaId: string): Promise<Record<string, PartnerInfo[]>> {
  const { supabase, user } = await requireUser();
  if (!user) return {};
  const mitglieder = (await ladeMitglieder(supabase, user.id)).filter((m) => !m.ich);
  if (!mitglieder.length) return {};
  const letzte = await ladeLetzte(supabase, [themaId]);
  const out: Record<string, PartnerInfo[]> = {};
  for (const l of letzte) {
    const m = mitglieder.find((x) => x.id === l.user_id);
    if (!m) continue;
    (out[`${l.art}|${l.nr}`] ??= []).push({ name: m.name, bewertung: l.bewertung, am: l.created_at });
  }
  // Leeres Objekt mit Namen, damit "noch nie gesehen" angezeigt werden kann
  out["_namen"] = mitglieder.map((m) => ({ name: m.name, bewertung: "", am: "" }));
  return out;
}

// ---------- Duell anlegen ----------

export type DuellEinstellung = {
  gegen: string;
  modus: "live" | "async";
  auswahl: { art: "alle" } | { art: "kurs"; kurs: string } | { art: "themen"; themen: string[] };
  anzahl: number;
  sekunden: number;
  nurMc: boolean;
  fragenArt: "zufall" | "luecken";
  /** feste Fragen (z. B. "Stärken tauschen") statt Auswahl */
  fragen?: DuellFrage[];
  /** Wette: Münzen je Person und optional ein echter Einsatz als Text */
  einsatz?: number;
  wette?: string;
};

type ThemaZeile = { id: string; titel: string; course_id: string; katalog: KatalogFrage[] | null; courses: { name: string } | null };

export async function duellAnlegen(e: DuellEinstellung): Promise<{ id?: string; fehler?: string }> {
  const { supabase, user } = await requireUser();
  if (!user) return { fehler: "Nicht angemeldet" };
  const mitglieder = await ladeMitglieder(supabase, user.id);
  if (!mitglieder.some((m) => m.id === e.gegen && !m.ich)) return { fehler: "Gegner nicht gefunden" };
  const anzahl = Math.min(Math.max(Math.round(e.anzahl) || 10, 3), 30);
  const sekunden = Math.min(Math.max(Math.round(e.sekunden) || 30, 10), 180);

  let q = supabase.from("lernthemen").select("id, titel, course_id, katalog, courses(name)").eq("status", "fertig");
  if (e.auswahl.art === "kurs") {
    // Vorlesung und Übungsgruppe mit gleichem Kurznamen gehören zusammen
    const { data: ks } = await supabase.from("courses").select("id, name");
    const name = (n: string) => kurz(kursName(n));
    const gewaehlt = (ks ?? []).find((k) => k.id === (e.auswahl as { kurs: string }).kurs);
    const ids = (ks ?? []).filter((k) => gewaehlt && name(k.name) === name(gewaehlt.name)).map((k) => k.id);
    q = q.in("course_id", ids.length ? ids : [e.auswahl.kurs]);
  }
  if (e.auswahl.art === "themen") q = q.in("id", e.auswahl.themen.slice(0, 200));
  const { data, error } = await q;
  if (error) return { fehler: error.message };
  const themen = (data ?? []) as unknown as ThemaZeile[];

  let fragen: DuellFrage[];
  if (e.fragen?.length) {
    fragen = e.fragen.slice(0, anzahl);
  } else {
    const kandidaten: DuellFrage[] = [];
    for (const t of themen)
      (t.katalog ?? []).forEach((f, n) => {
        if (f?.frage && (!e.nurMc || f.optionen?.length)) kandidaten.push({ t: t.id, n });
      });
    if (!kandidaten.length) return { fehler: e.nurMc ? "Keine Multiple-Choice-Fragen in dieser Auswahl" : "Keine fertigen Fragen in dieser Auswahl" };
    let sitzt = () => false;
    if (e.fragenArt === "luecken") {
      const nach = letzteNachPerson(await ladeLetzte(supabase, [...new Set(kandidaten.map((k) => k.t))]));
      sitzt = ((f: DuellFrage) => [user.id, e.gegen].some((u) => nach.get(u)?.get(`${f.t}|katalog|${f.n}`) === "richtig")) as () => boolean;
    }
    fragen = waehleFragen(kandidaten, anzahl, e.fragenArt, sitzt);
  }

  const titel = duellTitel(e, themen);
  // Wette: beide müssen den Einsatz frei haben
  const einsatz = Math.max(0, Math.min(10000, Math.round(Number(e.einsatz) || 0)));
  const wette = e.wette?.trim().slice(0, 80) || null;
  if (einsatz > 0) {
    const st = await ladeSpielstand(supabase, user.id);
    const ich = st?.konten.get(user.id)?.frei ?? 0;
    const er = st?.konten.get(e.gegen)?.frei ?? 0;
    if (ich < einsatz) return { fehler: `Du hast nur ${ich} Münzen frei.` };
    if (er < einsatz) return { fehler: `Dein Gegner hat nur ${er} Münzen frei. Setz höchstens ${er}.` };
  }
  const { data: neu, error: fehler } = await supabase
    .from("duelle")
    .insert({ von: user.id, gegen: e.gegen, modus: e.modus, titel, fragen, sekunden, status: e.modus === "live" ? "offen" : "laeuft", einsatz, wette })
    .select("id")
    .single();
  if (fehler || !neu) return { fehler: fehler?.message ?? "Duell konnte nicht angelegt werden" };
  revalidatePath("/duell");
  return { id: neu.id };
}

function duellTitel(e: DuellEinstellung, themen: ThemaZeile[]) {
  if (e.fragen?.length) return "Stärken-Duell";
  if (e.auswahl.art === "alle") return "Alle Fächer";
  const kurs = themen[0]?.courses?.name;
  if (e.auswahl.art === "kurs") return kurs ? kurz(kursName(kurs)) : "Ein Fach";
  if (themen.length === 1) return kurzTitel(themen[0].titel);
  return `${themen.length} Themen${kurs ? ` · ${kurz(kursName(kurs))}` : ""}`;
}

/** Revanche: gleiche Einstellungen, neue Zufallsfragen aus denselben Themen, Rollen getauscht */
export async function revanche(id: string): Promise<{ id?: string; fehler?: string }> {
  const { supabase, user } = await requireUser();
  if (!user) return { fehler: "Nicht angemeldet" };
  const d = await ladeDuell(supabase, id);
  if (!d) return { fehler: "Duell nicht gefunden" };
  const gegner = d.von === user.id ? d.gegen : d.von;
  const themen = [...new Set(d.fragen.map((f) => f.t))];
  return duellAnlegen({
    gegen: gegner,
    modus: d.modus,
    auswahl: { art: "themen", themen },
    anzahl: d.fragen.length,
    sekunden: d.sekunden,
    nurMc: false,
    fragenArt: "zufall",
    einsatz: d.einsatz ?? 0,
    wette: d.wette ?? undefined,
  });
}

// ---------- Ablauf ----------

async function ladeDuell(supabase: Db, id: string) {
  const { data } = await supabase.from("duelle").select("*").eq("id", id).maybeSingle();
  return data as Duell | null;
}

async function ladeAntworten(supabase: Db, id: string) {
  const { data } = await supabase.from("duell_antworten").select("*").eq("duell_id", id);
  return (data ?? []) as DuellAntwort[];
}

/** Aktueller Stand für die Show (mit Serverzeit, damit beide Geräte gleich ticken) */
export async function duellStand(id: string) {
  const { supabase } = await requireUser();
  const [duell, antworten] = await Promise.all([ladeDuell(supabase, id), ladeAntworten(supabase, id)]);
  return { duell, antworten, jetzt: Date.now() };
}

export async function beitreten(id: string) {
  const { supabase, user } = await requireUser();
  if (!user) return;
  await supabase
    .from("duelle")
    .update({ status: "laeuft", frage: 0, frage_start: new Date(Date.now() + COUNTDOWN_MS + 1000).toISOString() })
    .eq("id", id)
    .eq("gegen", user.id)
    .eq("status", "offen");
  revalidatePath("/duell");
}

/** Live-Einladung → Herausforderung (Fynn spielt später) */
export async function alsHerausforderung(id: string) {
  const { supabase, user } = await requireUser();
  if (!user) return;
  await supabase.from("duelle").update({ modus: "async", status: "laeuft" }).eq("id", id).eq("von", user.id).eq("status", "offen");
  revalidatePath("/duell");
}

export async function ablehnen(id: string) {
  const { supabase, user } = await requireUser();
  if (!user) return;
  const d = await ladeDuell(supabase, id);
  if (!d || d.status === "fertig") return;
  await supabase
    .from("duelle")
    .update({ status: d.von === user.id ? "abgebrochen" : "abgelehnt", fertig_at: new Date().toISOString() })
    .eq("id", id);
  revalidatePath("/duell");
}

type FrageInfo = { optionen?: { richtig: boolean }[]; afb?: number };

async function frageVon(supabase: Db, d: Duell, idx: number): Promise<{ f: FrageInfo | null; ref: DuellFrage | undefined }> {
  const ref = d.fragen[idx];
  if (!ref) return { f: null, ref };
  const { data } = await supabase.from("lernthemen").select("katalog").eq("id", ref.t).maybeSingle();
  const f = ((data?.katalog as KatalogFrage[] | null) ?? [])[ref.n] ?? null;
  return { f, ref };
}

/** Eingesetzte Joker für diese Frage */
async function meineJoker(supabase: Db, userId: string, duellId: string, idx: number) {
  const { data } = await supabase.from("shop_kaeufe").select("artikel").eq("user_id", userId).eq("ziel", `${duellId}:${idx}`);
  return (data ?? []).map((x) => x.artikel as string);
}

/** Lernfortschritt: Duell-Antworten zählen wie normales Üben (Wiederholen, Schwächen, Rangliste) */
async function lernAntwort(supabase: Db, userId: string, ref: DuellFrage, b: Bewertung, afb?: number) {
  await supabase.from("antworten").insert({ user_id: userId, thema_id: ref.t, art: "katalog", nr: ref.n, afb: afb ?? null, bewertung: b });
}

/**
 * Antwort einloggen. MC wird sofort bewertet; offene Fragen bewertet jeder danach selbst (selbstBewerten).
 * gewaehlt = null bei offenen Fragen; ms = null, wenn die Zeit abgelaufen ist.
 */
export async function einloggen(id: string, idx: number, gewaehlt: number[] | null, ms: number | null, text?: string) {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false };
  const d = await ladeDuell(supabase, id);
  if (!d || d.status !== "laeuft" || ![d.von, d.gegen].includes(user.id)) return { ok: false };
  if (d.modus === "live" && d.frage !== idx) return { ok: false };
  const { f, ref } = await frageVon(supabase, d, idx);
  if (!ref) return { ok: false };
  const mc = !!f?.optionen?.length;
  const joker = await meineJoker(supabase, user.id, id, idx);
  const zeit = ms === null ? null : Math.max(0, Math.min(Math.round(ms), (d.sekunden + (joker.includes("joker-zeit") ? 15 : 0)) * 1000));
  const bewertung = mc ? mcBewertung(f!.optionen!, gewaehlt ?? []) : null;
  const faktor = joker.includes("joker-doppelt") ? 2 : 1;
  const { error } = await supabase.from("duell_antworten").insert({
    duell_id: id,
    user_id: user.id,
    idx,
    gewaehlt: mc ? (gewaehlt ?? []) : null,
    ms: zeit,
    bewertung,
    punkte: punkteFuer(bewertung, zeit, d.sekunden, mc) * faktor,
    antwort: !mc && text?.trim() ? text.trim().slice(0, 4000) : null,
    joker: joker.length ? joker.join(",") : null,
  });
  if (error) return { ok: error.code === "23505" }; // schon eingeloggt
  if (bewertung) await lernAntwort(supabase, user.id, ref, bewertung, f?.afb);
  return { ok: true };
}

/** Offene Frage: nach dem Aufdecken selbst einschätzen */
export async function selbstBewerten(id: string, idx: number, b: Bewertung, feedback?: string) {
  const { supabase, user } = await requireUser();
  if (!user || !["richtig", "teilweise", "falsch"].includes(b)) return { ok: false };
  const d = await ladeDuell(supabase, id);
  if (!d || d.status !== "laeuft") return { ok: false };
  const { f, ref } = await frageVon(supabase, d, idx);
  if (!ref || f?.optionen?.length) return { ok: false };
  // Noch nicht eingeloggt (Zeit lief ab, während die Lösung schon da war): jetzt nachholen
  await supabase.from("duell_antworten").upsert(
    { duell_id: id, user_id: user.id, idx, gewaehlt: null, ms: null, bewertung: null, punkte: 0 },
    { onConflict: "duell_id,user_id,idx", ignoreDuplicates: true },
  );
  const { data } = await supabase
    .from("duell_antworten")
    .update({ bewertung: b, punkte: punkteFuer(b, null, d.sekunden, false) * ((await meineJoker(supabase, user.id, id, idx)).includes("joker-doppelt") ? 2 : 1), feedback: feedback?.slice(0, 2000) ?? null })
    .eq("duell_id", id)
    .eq("user_id", user.id)
    .eq("idx", idx)
    .is("bewertung", null)
    .select("idx");
  if (data?.length) await lernAntwort(supabase, user.id, ref, b, f?.afb);
  return { ok: true };
}

/** Bereit für die nächste Frage. Live: schaltet weiter, sobald beide bereit sind. Herausforderung: eigene nächste Frage. */
export async function bereit(id: string, idx: number) {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false };
  const d = await ladeDuell(supabase, id);
  if (!d || d.status !== "laeuft") return { ok: false };
  // Ohne Antwort (z. B. Seite neu geladen): als nicht beantwortet zählen
  await supabase.from("duell_antworten").upsert(
    { duell_id: id, user_id: user.id, idx, gewaehlt: null, ms: null, bewertung: null, punkte: 0 },
    { onConflict: "duell_id,user_id,idx", ignoreDuplicates: true },
  );
  await supabase.from("duell_antworten").update({ bereit: true }).eq("duell_id", id).eq("user_id", user.id).eq("idx", idx);
  if (d.modus === "live") await weiter(id, idx);
  else {
    const alle = await ladeAntworten(supabase, id);
    const fertig = [d.von, d.gegen].every((u) => eigenerStand(alle, u, d.fragen.length) >= d.fragen.length);
    if (fertig) await supabase.from("duelle").update({ status: "fertig", fertig_at: new Date().toISOString() }).eq("id", id).eq("status", "laeuft");
  }
  return { ok: true };
}

/** Live: zur nächsten Frage, wenn beide bereit sind oder lange genug gewartet wurde (idempotent über frage = idx) */
export async function weiter(id: string, idx: number) {
  const { supabase, user } = await requireUser();
  if (!user) return { ok: false };
  const d = await ladeDuell(supabase, id);
  if (!d || d.modus !== "live" || d.status !== "laeuft" || d.frage !== idx) return { ok: false };
  if (!darfWeiter(d, await ladeAntworten(supabase, id), Date.now())) return { ok: false };
  const ende = idx + 1 >= d.fragen.length;
  await supabase
    .from("duelle")
    .update(
      ende
        ? { status: "fertig", fertig_at: new Date().toISOString() }
        : { frage: idx + 1, frage_start: new Date(Date.now() + COUNTDOWN_MS).toISOString() },
    )
    .eq("id", id)
    .eq("frage", idx)
    .eq("status", "laeuft");
  return { ok: true };
}

// ---------- Hinweise ----------

export type OffenesDuell = { id: string; titel: string; modus: "live" | "async"; vonName: string; anzahl: number; neu: boolean };

/** Einladungen an mich: Live-Duelle, die warten, und Herausforderungen, die ich noch spielen muss */
export async function offeneDuelle(): Promise<OffenesDuell[]> {
  const { supabase, user } = await requireUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from("duelle")
    .select("id, von, gegen, modus, titel, fragen, status, created_at")
    .in("status", ["offen", "laeuft"])
    .gte("created_at", new Date(Date.now() - 14 * 86_400_000).toISOString())
    .order("created_at", { ascending: false })
    .limit(20);
  if (error || !data?.length) return [];
  const duelle = data as Duell[];
  const asyncIds = duelle.filter((d) => d.modus === "async").map((d) => d.id);
  const { data: meine } = asyncIds.length
    ? await supabase.from("duell_antworten").select("duell_id, idx, bereit, user_id").in("duell_id", asyncIds).eq("user_id", user.id)
    : { data: [] };
  const mitglieder = await ladeMitglieder(supabase, user.id);
  const name = (id: string) => mitglieder.find((m) => m.id === id)?.name ?? "Jemand";
  return duelle
    .filter((d) => {
      if (d.modus === "live") return d.gegen === user.id && d.status === "offen" && Date.now() - Date.parse(d.created_at) < 30 * 60000;
      return eigenerStand((meine ?? []) as DuellAntwort[], user.id, d.fragen.length) < d.fragen.length;
    })
    .map((d) => ({
      id: d.id,
      titel: d.titel,
      modus: d.modus,
      vonName: d.von === user.id ? "dir" : name(d.von),
      anzahl: d.fragen.length,
      neu: d.von !== user.id,
    }));
}
