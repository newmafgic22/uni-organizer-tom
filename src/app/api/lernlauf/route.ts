import { NextResponse, type NextRequest } from "next/server";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { createAdminClient } from "@/lib/supabase/server";
import { korrigiere, korrigiereFach } from "@/lib/korrekturen";
import { ladeTermine } from "@/lib/daten";
import { istKlausur } from "@/lib/ical";
import { altklausurTermine, ausschnittMarke, istAltklausur, istCotutor, istKlausurFragenFolie, klausurFragenTitel, istNebenmaterial, istLoesung, istUebungsblatt, istUebungsLoesung, istUebungsTitel, uebungsTermine, vorlesungFinden } from "@/lib/altklausur";
import { faecherBauen, pruefeGliederung } from "@/lib/gliederung";
import { kurz } from "@/lib/farben";
import { themenAnlegen } from "@/lib/einreihen";
import { einordnen, pruefeRoh, type Eintrag } from "@/lib/glossar";
import { pruefeKiKarten } from "@/lib/karteikarten";
import { aufgabeId, formelId, hatFormeln, ohneZaehlung, pruefeFormeln, zaehlungUebernehmen, type Formelsammlung } from "@/lib/formeln";
import { hatSpickzettel, MAX_ZEICHEN, pruefeSpickzettel, spickRegel, zeichen } from "@/lib/spickzettel";
import { steckbriefFuer } from "@/lib/steckbrief";
import { klausurInfoMitGrenze, STOFFGRENZEN, stoffgrenzeFuer, textBisGrenze } from "@/lib/stoffgrenze";
import { leseGrafik, ohneGrafiken, pruefeGrafik } from "@/lib/grafik";
import { handoutPasst, istFolienDatei, istLernmodul, anzeigeName, schoenerTitel, autorJahr, istHauptdatei, klausurFuer, pruefeListe, vorlesungsNr, wirdZitiert, type Aufgabe, type KatalogFrage } from "@/lib/lernen";

// Schnittstelle für den Lernlauf (GitHub Actions).
// Anmeldung ohne gespeichertes Geheimnis: GitHub stellt jedem Lauf ein signiertes OIDC-Token aus.
// Wir akzeptieren nur Tokens aus Toms Repo, vom main-Branch.

const ISSUER = "https://token.actions.githubusercontent.com";
const JWKS = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks`));
const REPO = process.env.LERNLAUF_REPO ?? "newmafgic22/uni-organizer-tom";
const AUDIENCE = "uni-organizer-lernlauf";

async function erlaubt(req: NextRequest) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, JWKS, { issuer: ISSUER, audience: AUDIENCE });
    return payload.repository === REPO && payload.ref === "refs/heads/main";
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!(await erlaubt(req))) return NextResponse.json({ fehler: "nicht erlaubt" }, { status: 401 });
  const db = createAdminClient();
  const body = await req.json().catch(() => null);

  // Endgültig fehlgeschlagene Themen nach 6 Stunden noch einmal versuchen (oft war es nur ein Aussetzer)
  await db
    .from("lernthemen")
    .update({ status: "wartet", versuche: 0 })
    .eq("status", "fehler")
    .lt("gestartet_at", new Date(Date.now() - 6 * 3600_000).toISOString());

  if (body?.aktion === "anzahl") {
    await stoffgrenzenAnwenden(db).catch(() => {});
    await klausurTermineAktualisieren(db).catch(() => {});
    await handoutAuffrischen(db).catch(() => {});
    await uebungsblaetterPflegen(db).catch(() => {});
    const { count } = await db.from("lernthemen").select("id", { count: "exact", head: true }).eq("status", "wartet").lt("versuche", 3);
    // gemeldete Fragen zählen mit, damit der Lernlauf auch dafür startet
    const { count: meldungen } = await db.from("meldungen").select("id", { count: "exact", head: true }).eq("status", "offen");
    const gliederungen = (await offeneGliederungen(db).catch(() => [])).length;
    const glossar = await offeneGlossarThemen(db).then((x) => x.length).catch(() => 0);
    const grafiken = await offeneGrafikThemen(db).then((x) => x.length).catch(() => 0);
    const karten = await offeneKartenThemen(db).then((x) => x.length).catch(() => 0);
    const formeln = await offeneFormeln(db).then((x) => x.length).catch(() => 0);
    const haeufigkeit = await offeneZaehlungen(db).then((x) => x.length).catch(() => 0);
    const spickzettel = await offeneSpickzettel(db).then((x) => x.length).catch(() => 0);
    return NextResponse.json({ anzahl: (count ?? 0) + (meldungen ?? 0) + gliederungen + glossar + grafiken + karten + formeln + haeufigkeit + spickzettel, themen: count ?? 0, meldungen: meldungen ?? 0, gliederungen, glossar, grafiken, karten, formeln, haeufigkeit, spickzettel });
  }

  // Überblick für die Diagnose (im Protokoll des Lernlaufs): je Kurs alle Dateien und was daraus geworden ist
  if (body?.aktion === "stand") {
    const { data: kurse } = await db.from("courses").select("id, name, gliederung_at, formeln_at").order("name");
    const { data: mats } = await db.from("materials").select("id, course_id, ordner, dateiname, hat_text, groesse").order("ordner").order("dateiname").limit(5000);
    const { data: themen } = await db
      .from("lernthemen")
      .select("id, course_id, material_id, titel, art, status, versuche, fehler, klausur_am, katalog_anzahl, karten_at, grafik_at, glossar_at")
      .limit(5000);
    return NextResponse.json({
      kurse: (kurse ?? []).map((k) => ({
        name: k.name,
        gliederung_at: k.gliederung_at,
        formeln_at: k.formeln_at,
        dateien: (mats ?? [])
          .filter((m) => m.course_id === k.id)
          .map((m) => {
            const t = (themen ?? []).find((x) => x.material_id === m.id);
            return {
              datei: `${m.ordner ? m.ordner + "/" : ""}${m.dateiname}`,
              text: !!m.hat_text,
              kb: Math.round((m.groesse ?? 0) / 1024),
              altklausur: istLoesung(m.dateiname) ? "loesung" : altklausurTermine([m]).length ? "ja" : "",
              thema: t ? { titel: t.titel, art: t.art, status: t.status, versuche: t.versuche, fehler: t.fehler, fragen: t.katalog_anzahl, karten: !!t.karten_at, grafik: !!t.grafik_at, glossar: !!t.glossar_at } : null,
            };
          }),
      })),
    });
  }

  // Lesender Export für die Probeklausur-Erstellung (modus=export:<Muster> im Lernlauf): Klausur-Infos,
  // Zusammenfassungen der Vorlesungsthemen und die Aufgaben der Altklausuren eines Fachs. Ändert nichts.
  if (body?.aktion === "export") {
    let muster: RegExp;
    try {
      muster = new RegExp(String(body.kurs ?? "").slice(0, 60), "i");
    } catch {
      return NextResponse.json({ fehler: "kurs ist kein gültiges Muster" }, { status: 400 });
    }
    const { data: kurse } = await db.from("courses").select("id, name, klausur_info, formeln, spickzettel").order("name");
    const passend = (kurse ?? []).filter((k) => muster.test(k.name));
    if (body.suche) {
      // Textstellen aus den Original-Dateien (z. B. Hinweise zum Klausurformat in den Folien)
      let suche: RegExp;
      try {
        suche = new RegExp(String(body.suche).slice(0, 200), "gi");
      } catch {
        return NextResponse.json({ fehler: "suche ist kein gültiges Muster" }, { status: 400 });
      }
      const { data: mats } = await db.from("materials").select("dateiname, ordner, inhalt").in("course_id", passend.map((k) => k.id)).eq("hat_text", true).limit(1000);
      const stellen: { datei: string; text: string }[] = [];
      for (const m of mats ?? []) {
        const inhalt = (m.inhalt ?? "") as string;
        let letzte = -5000;
        for (const t of inhalt.matchAll(suche)) {
          if (t.index - letzte < 1500 || stellen.length >= 150) continue;
          letzte = t.index;
          stellen.push({ datei: `${m.ordner ? m.ordner + "/" : ""}${m.dateiname}`, text: inhalt.slice(Math.max(0, t.index - 1200), t.index + 1800) });
        }
      }
      return NextResponse.json({ stellen });
    }
    const { data: themen } = await db
      .from("lernthemen")
      .select("course_id, titel, art, zusammenfassung, katalog, aufgaben, karten")
      .in("course_id", passend.map((k) => k.id))
      .eq("status", "fertig")
      .order("titel")
      .limit(400);
    return NextResponse.json({
      kurse: passend.map((k) => ({
        name: k.name,
        klausur_info: k.klausur_info,
        formeln: k.formeln,
        spickzettel: k.spickzettel,
        themen: (themen ?? []).filter((t) => t.course_id === k.id).map((t) => ({ titel: t.titel, art: t.art, zusammenfassung: t.art === "altklausur" ? undefined : t.zusammenfassung, katalog: t.katalog, aufgaben: t.aufgaben, karten: t.karten })),
      })),
    });
  }

  // Von Hand geprüfte Korrekturen eintragen (modus=korrigieren, siehe src/lib/korrekturen.ts); mehrfach ausführen schadet nicht
  if (body?.aktion === "korrigieren") {
    const { data: kurse } = await db.from("courses").select("id, name, formeln, spickzettel");
    const name = new Map((kurse ?? []).map((k) => [k.id as string, k.name as string]));
    const { data: themen, error } = await db.from("lernthemen").select("id, course_id, titel, zusammenfassung, katalog, aufgaben, karten").eq("status", "fertig").limit(2000);
    if (error) return NextResponse.json({ fehler: error.message }, { status: 500 });
    const geaendert: { titel: string; anzahl: number; fehler?: string }[] = [];
    for (const t of themen ?? []) {
      const neu = korrigiere({ kurs: name.get(t.course_id) ?? "", titel: t.titel, zusammenfassung: t.zusammenfassung, katalog: t.katalog as KatalogFrage[] | null, aufgaben: t.aufgaben as Aufgabe[] | null, karten: t.karten });
      if (!neu) continue;
      const { anzahl, ...felder } = neu;
      const { error: f } = await db.from("lernthemen").update(felder).eq("id", t.id);
      geaendert.push({ titel: neu.titel, anzahl, ...(f ? { fehler: f.message } : {}) });
    }
    for (const k of kurse ?? [])
      for (const feld of ["formeln", "spickzettel"] as const) {
        const neu = korrigiereFach(k.name, k[feld]);
        if (!neu) continue;
        const { error: f } = await db.from("courses").update({ [feld]: neu.inhalt }).eq("id", k.id);
        geaendert.push({ titel: `${k.name}, ${feld}`, anzahl: neu.anzahl, ...(f ? { fehler: f.message } : {}) });
      }
    return NextResponse.json({ geaendert });
  }

  if (body?.aktion === "holen") {
    // Hängengebliebene Läufe wieder freigeben (Läufe laufen nie parallel, ein Thema dauert max. 25 min)
    await db
      .from("lernthemen")
      .update({ status: "wartet" })
      .eq("status", "laeuft")
      .lt("gestartet_at", new Date(Date.now() - 30 * 60_000).toISOString());

    const nurSofort = body.modus === "sofort";
    const anzahl = Math.min(Math.max(Number(body.anzahl) || 1, 1), 5);
    let q = db
      .from("lernthemen")
      .select("id, titel, material_id, course_id, versuche, art, klausur_am, courses(name, klausur_info)")
      .eq("status", "wartet")
      .lt("versuche", 3)
      .order("sofort", { ascending: false })
      // strikt in Klausur-Reihenfolge, innerhalb eines Kurses nach Vorlesungsnummer
      .order("klausur_am", { ascending: true, nullsFirst: false })
      .order("course_id", { ascending: true })
      .order("titel", { ascending: true })
      .limit(anzahl);
    if (nurSofort) q = q.eq("sofort", true);
    const { data: themen, error } = await q;
    if (error) return NextResponse.json({ fehler: error.message }, { status: 500 });

    const aufgaben = [];
    for (const t of themen ?? []) {
      const { data: m } = await db.from("materials").select("inhalt, dateiname, ordner").eq("id", t.material_id).single();
      await db
        .from("lernthemen")
        .update({ status: "laeuft", gestartet_at: new Date().toISOString(), versuche: t.versuche + 1, fehler: null })
        .eq("id", t.id);
      const c = t.courses as unknown as { name: string; klausur_info: string | null } | null;
      if (t.art === "altklausur") {
        aufgaben.push({
          id: t.id,
          // Übungsblätter laufen wie Altklausuren, bekommen aber einen eigenen Auftrag
          art: istUebungsTitel(t.titel) ? "uebung" : "altklausur",
          titel: t.titel,
          kurs: c?.name ?? "",
          klausur_info: c?.klausur_info ?? "",
          dateiname: m?.dateiname,
          text: m?.inhalt ?? "",
          ...(await altklausurDateien(db, t.course_id, t.material_id, t.klausur_am)),
        });
        continue;
      }
      const zusatz = await zusatzMaterial(db, t.course_id, t.material_id, m?.dateiname ?? "", m?.inhalt ?? "");
      aufgaben.push({
        id: t.id,
        art: "vorlesung",
        titel: t.titel,
        kurs: c?.name ?? "",
        // nicht klausurrelevante Folien (Stoffgrenze) bekommt der Lernlauf gar nicht erst zu sehen
        klausur_info: klausurInfoMitGrenze(c?.klausur_info, m?.dateiname),
        dateiname: m?.dateiname,
        text: textBisGrenze(m?.dateiname, m?.inhalt ?? ""),
        zusatz,
      });
    }
    return NextResponse.json({ themen: aufgaben });
  }

  if (body?.aktion === "ergebnis") {
    try {
      const zusammenfassung = String(body.zusammenfassung ?? "").trim();
      if (zusammenfassung.length < 200) throw new Error("Zusammenfassung fehlt oder ist zu kurz");
      let katalog = pruefeListe<KatalogFrage>(body.katalog, ["frage", "antwort"]);
      const aufgaben = pruefeListe<Aufgabe>(body.aufgaben ?? [], ["aufgabe", "loesung"]);
      const { data: alt } = await db.from("lernthemen").select("titel, art, course_id, klausur_am").eq("id", String(body.id)).single();
      const altklausur = alt?.art === "altklausur";
      if (katalog.length < (altklausur ? 3 : 5)) throw new Error("zu wenige Katalogfragen");
      if (altklausur) {
        // jede Aufgabe der passenden Vorlesung zuordnen (für "Wo steht das?" und Üben nach Thema)
        const themen = await vorlesungsThemen(db, alt.course_id, alt.klausur_am);
        katalog = katalog.map((f) => ({ ...f, stelle_thema: vorlesungFinden(f.vorlesung, themen) }));
      }
      const { error } = await db
        .from("lernthemen")
        .update({
          status: "fertig",
          titel: altklausur ? alt.titel : schoenerTitel(alt?.titel ?? "", zusammenfassung),
          zusammenfassung,
          katalog,
          aufgaben,
          fertig_at: new Date().toISOString(),
          sofort: false,
          fehler: null,
        })
        .eq("id", String(body.id));
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true });
    } catch (e) {
      return NextResponse.json({ fehler: e instanceof Error ? e.message : String(e) }, { status: 400 });
    }
  }

  if (body?.aktion === "fehler") {
    const { data: t } = await db.from("lernthemen").select("versuche").eq("id", String(body.id)).single();
    const endgueltig = (t?.versuche ?? 0) >= 3;
    await db
      .from("lernthemen")
      .update({
        status: endgueltig ? "fehler" : "wartet",
        fehler: String(body.meldung ?? "").slice(0, 1000),
        // Bei Abo-Limit nicht als Versuch zählen
        ...(body.limit ? { versuche: Math.max((t?.versuche ?? 1) - 1, 0) } : {}),
      })
      .eq("id", String(body.id));
    return NextResponse.json({ ok: true });
  }

  if (body?.aktion === "gliederung_holen") {
    // ein Fach, dessen Themen fertig sind, aber noch nicht (vollständig) in Kapitel gegliedert
    const offen = await offeneGliederungen(db).catch(() => []);
    const f = offen[0];
    if (!f) return NextResponse.json({ fach: null });
    await db.from("courses").update({ gliederung_at: new Date().toISOString() }).eq("id", f.id);
    const { data: ks } = await db.from("courses").select("klausur_info").in("id", f.kursIds);
    const { data: ts } = await db.from("lernthemen").select("id, titel, zusammenfassung").in("id", f.themen);
    const themen = (ts ?? [])
      .map((t) => ({ id: t.id, titel: schoenerTitel(t.titel, t.zusammenfassung), zusammenfassung: t.zusammenfassung ?? "" }))
      .sort((a, b) => a.titel.localeCompare(b.titel, "de", { numeric: true }));
    return NextResponse.json({
      fach: { id: f.id, name: f.name, klausur_info: (ks ?? []).map((k) => k.klausur_info).filter(Boolean).join("\n\n"), themen, bisher: f.bisher },
    });
  }

  if (body?.aktion === "gliederung_ergebnis") {
    try {
      const id = String(body.id);
      const offen = await offeneGliederungen(db, true);
      const f = offen.find((x) => x.id === id);
      if (!f) throw new Error("Fach nicht gefunden");
      const g = pruefeGliederung(body.gliederung, new Set(f.themen));
      if (!g) throw new Error("Gliederung ungültig");
      const drin = new Set(g.kapitel.flatMap((k) => k.themen));
      const fehlen = f.themen.filter((t) => !drin.has(t));
      if (fehlen.length > Math.max(1, f.themen.length / 10)) throw new Error(`${fehlen.length} Themen fehlen in der Gliederung`);
      // einzelne vergessene Themen ins letzte Kapitel, damit nichts verloren geht
      if (fehlen.length) g.kapitel[g.kapitel.length - 1].themen.push(...fehlen);
      await db.from("courses").update({ gliederung: null }).in("id", f.kursIds).neq("id", id);
      const { error } = await db.from("courses").update({ gliederung: g, gliederung_at: new Date().toISOString() }).eq("id", id);
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, kapitel: g.kapitel.length });
    } catch (e) {
      return NextResponse.json({ fehler: e instanceof Error ? e.message : String(e) }, { status: 400 });
    }
  }

  if (body?.aktion === "formeln_holen") {
    // ein Fach mit Rechenstoff ohne (aktuelle) Formelsammlung, in Klausur-Reihenfolge
    const f = (await offeneFormeln(db).catch(() => []))[0];
    if (!f) return NextResponse.json({ fach: null });
    await db.from("courses").update({ formeln_versuch: new Date().toISOString() }).eq("id", f.id);
    const { data: ks } = await db.from("courses").select("klausur_info").in("id", f.kursIds);
    const { data: ts } = await db.from("lernthemen").select("id, titel, zusammenfassung").in("id", f.themen);
    const { data: alt } = await db.from("lernthemen").select("titel, katalog").in("course_id", f.kursIds).eq("art", "altklausur").eq("status", "fertig").limit(40);
    const themen = (ts ?? [])
      .map((t) => ({ id: t.id, titel: schoenerTitel(t.titel, t.zusammenfassung), zusammenfassung: t.zusammenfassung ?? "" }))
      .sort((a, b) => a.titel.localeCompare(b.titel, "de", { numeric: true }));
    // aus Altklausuren nur Rechenaufgaben (mit Rechenweg oder Zahlen in der Lösung)
    const altklausuren = (alt ?? [])
      .map((a) => ({
        titel: a.titel as string,
        aufgaben: ((a.katalog ?? []) as KatalogFrage[])
          .filter((k) => k.schritte?.length || /\d+[,.]\d|=/.test(k.antwort))
          .map((k) => `### ${k.quelle ?? "Aufgabe"}\n${k.frage}\n\n**Lösung:** ${k.antwort}${k.schritte?.length ? `\n${k.schritte.map((x, i) => `${i + 1}. ${x}`).join("\n")}` : ""}`),
      }))
      .filter((a) => a.aufgaben.length);
    // Hilfsmittel aus dem Steckbrief dazu (z. B. QM: kein Taschenrechner), damit die Rechenbeispiele dazu passen
    const hilfsmittel = (steckbriefFuer(f.name)?.klausur ?? []).filter((k) => /hilfsmittel|rechner/i.test(k.label)).map((k) => `${k.label}: ${k.wert}`);
    return NextResponse.json({ fach: { id: f.id, name: f.name, klausur_info: [...hilfsmittel, ...(ks ?? []).map((k) => k.klausur_info)].filter(Boolean).join("\n\n"), themen, altklausuren } });
  }

  if (body?.aktion === "formeln_ergebnis") {
    try {
      const id = String(body.id);
      const { data: k } = await db.from("courses").select("id, user_id").eq("id", id).single();
      if (!k) throw new Error("Fach nicht gefunden");
      const { data: ts } = await db.from("lernthemen").select("id").eq("user_id", k.user_id);
      const neu = pruefeFormeln(body.formeln, new Set((ts ?? []).map((t) => t.id as string)));
      if (!neu) throw new Error("Formelsammlung ungültig");
      // Altklausur-Häufigkeit wird danach für die neue Sammlung frisch zugeordnet
      const f = ohneZaehlung(neu);
      const { error } = await db.from("courses").update({ formeln: f, formeln_at: new Date().toISOString() }).eq("id", id);
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, formeln: f.gruppen.reduce((a, g) => a + g.formeln.length, 0) });
    } catch (e) {
      return NextResponse.json({ fehler: e instanceof Error ? e.message : String(e) }, { status: 400 });
    }
  }

  if (body?.aktion === "haeufigkeit_holen") {
    // eine aktuelle Formelsammlung, deren Formeln noch nicht den echten Altklausuren zugeordnet sind
    const f = (await offeneZaehlungen(db).catch(() => []))[0];
    if (!f) return NextResponse.json({ fach: null });
    await db.from("courses").update({ formeln: { ...f.sammlung, zaehlung_versuch: new Date().toISOString() } }).eq("id", f.id);
    const formeln = f.sammlung.gruppen.flatMap((g, gi) => g.formeln.map((x, fi) => ({ id: formelId(gi, fi), gruppe: g.titel, name: x.name, formel: x.formel, wann: x.wann ?? "" })));
    const klausuren = f.klausuren.map((k, ki) => ({
      id: aufgabeId(ki + 1, 1).split("-")[0],
      titel: k.titel,
      aufgaben: k.katalog.map((a, ai) => ({
        id: aufgabeId(ki + 1, ai + 1),
        text: `${a.quelle ? `(${a.quelle}) ` : ""}${a.frage}\n\n**Lösung:** ${a.antwort}${a.schritte?.length ? `\n${a.schritte.map((x, i) => `${i + 1}. ${x}`).join("\n")}` : ""}`,
      })),
    }));
    return NextResponse.json({ fach: { id: f.id, name: f.name, formeln, klausuren, basis: { ids: f.klausuren.map((k) => k.id), aufgaben: f.klausuren.map((k) => k.katalog.length) } } });
  }

  if (body?.aktion === "haeufigkeit_ergebnis") {
    try {
      const id = String(body.id ?? "");
      const offen = (await offeneZaehlungen(db, true)).find((x) => x.id === id);
      if (!offen) throw new Error("Fach nicht (mehr) offen");
      const ids = offen.klausuren.map((k) => k.id);
      const basis = (body.basis ?? {}) as { ids?: unknown };
      if (JSON.stringify(basis.ids) !== JSON.stringify(ids)) throw new Error("Altklausuren haben sich inzwischen geändert");
      const neu = zaehlungUebernehmen(offen.sammlung, body.zuordnung, ids, offen.klausuren.map((k) => k.katalog.length));
      const { error } = await db.from("courses").update({ formeln: neu }).eq("id", id);
      if (error) throw new Error(error.message);
      const gezaehlt = neu.gruppen.flatMap((g) => g.formeln).filter((x) => (x.alt?.a ?? 0) > 0).length;
      return NextResponse.json({ ok: true, formeln: gezaehlt, klausuren: ids.length });
    } catch (e) {
      return NextResponse.json({ fehler: e instanceof Error ? e.message : String(e) }, { status: 400 });
    }
  }

  if (body?.aktion === "spickzettel_holen") {
    // ein Fach, in dem ein Spickzettel erlaubt ist und noch keiner (aktueller) da ist
    const f = (await offeneSpickzettel(db).catch(() => []))[0];
    if (!f) return NextResponse.json({ fach: null });
    await db.from("courses").update({ spickzettel_versuch: new Date().toISOString() }).eq("id", f.id);
    const { data: ks } = await db.from("courses").select("klausur_info, formeln").in("id", f.kursIds);
    const { data: ts } = await db.from("lernthemen").select("id, titel, zusammenfassung, aufgaben").in("id", f.themen);
    const { data: alt } = await db.from("lernthemen").select("titel, katalog").in("course_id", f.kursIds).eq("art", "altklausur").eq("status", "fertig").limit(40);
    const themen = (ts ?? [])
      .map((t) => ({
        titel: schoenerTitel(t.titel, t.zusammenfassung),
        zusammenfassung: t.zusammenfassung ?? "",
        aufgaben: ((t.aufgaben ?? []) as Aufgabe[]).map((a) => `### Aufgabe\n${a.aufgabe}\n\n**Lösung:** ${a.loesung}`),
      }))
      .sort((a, b) => a.titel.localeCompare(b.titel, "de", { numeric: true }));
    const altklausuren = (alt ?? [])
      .map((a) => ({
        titel: a.titel as string,
        aufgaben: ((a.katalog ?? []) as KatalogFrage[]).map((k) => `### ${k.quelle ?? "Aufgabe"}\n${k.frage}\n\n**Lösung:** ${k.antwort}${k.schritte?.length ? `\n${k.schritte.map((x, i) => `${i + 1}. ${x}`).join("\n")}` : ""}`),
      }))
      .filter((a) => a.aufgaben.length);
    const sammlung = (ks ?? []).map((k) => pruefeFormeln(k.formeln)).find(Boolean);
    const formeln = (sammlung?.gruppen ?? []).map((g) => `## ${g.titel}\n${g.formeln.map((x) => `- ${x.name}: $${x.formel}$${x.falle ? ` (Falle: ${x.falle})` : ""}`).join("\n")}`).join("\n\n");
    const fakten = (steckbriefFuer(f.name)?.klausur ?? []).map((k) => `${k.label}: ${k.wert}`);
    const klausur_info = [spickRegel(f.name)?.regel, ...fakten, ...(ks ?? []).map((k) => k.klausur_info)].filter(Boolean).join("\n\n");
    return NextResponse.json({ fach: { id: f.id, name: f.name, klausur_info, themen, altklausuren, formeln, max_zeichen: MAX_ZEICHEN } });
  }

  if (body?.aktion === "spickzettel_ergebnis") {
    try {
      const id = String(body.id);
      const s = pruefeSpickzettel(body.spickzettel);
      if (!s) throw new Error("Spickzettel ungültig");
      if (zeichen(s) > MAX_ZEICHEN) throw new Error(`Spickzettel zu lang (${zeichen(s)} Zeichen, höchstens ${MAX_ZEICHEN})`);
      const { error } = await db.from("courses").update({ spickzettel: s, spickzettel_at: new Date().toISOString() }).eq("id", id);
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, bloecke: s.bloecke.length, zeichen: zeichen(s) });
    } catch (e) {
      return NextResponse.json({ fehler: e instanceof Error ? e.message : String(e) }, { status: 400 });
    }
  }

  if (body?.aktion === "glossar_holen") {
    // bis zu 4 fertige Themen eines Fachs, deren Fachbegriffe noch nicht im Glossar sind (in Klausur-Reihenfolge).
    // vor_themen: nur, wenn die Klausur nicht später ist als die des nächsten wartenden Themas (strikte Klausur-Reihenfolge).
    const offen = await offeneGlossarThemen(db).catch(() => []);
    if (!offen.length) return NextResponse.json({ paket: null });
    const erstes = offen[0];
    if (body.vor_themen) {
      const { data: w } = await db.from("lernthemen").select("klausur_am").eq("status", "wartet").lt("versuche", 3).order("klausur_am", { ascending: true, nullsFirst: false }).limit(1);
      const naechste = w?.[0]?.klausur_am;
      if (naechste && (!erstes.klausur_am || erstes.klausur_am > naechste)) return NextResponse.json({ paket: null });
    }
    const paket = offen.filter((t) => t.user_id === erstes.user_id && t.fach === erstes.fach).slice(0, 4);
    await db.from("lernthemen").update({ glossar_versuch: new Date().toISOString() }).in("id", paket.map((t) => t.id));
    const { data: ts } = await db.from("lernthemen").select("id, titel, zusammenfassung").in("id", paket.map((t) => t.id));
    const { data: vorhanden } = await db.from("glossar").select("begriff, synonyme, kurz, faecher").eq("user_id", erstes.user_id);
    return NextResponse.json({
      paket: {
        fach: erstes.fach,
        themen: (ts ?? []).map((t) => ({ id: t.id, titel: schoenerTitel(t.titel, t.zusammenfassung), zusammenfassung: t.zusammenfassung ?? "" })),
        vorhanden: (vorhanden ?? []).map((v) => ({ begriff: v.begriff, synonyme: v.synonyme, faecher: ((v.faecher ?? []) as { fach: string }[]).map((f) => f.fach), kurz: v.kurz })),
      },
    });
  }

  if (body?.aktion === "glossar_ergebnis") {
    try {
      const ids = (Array.isArray(body.themen) ? body.themen : []).map(String);
      const { data: ts } = await db.from("lernthemen").select("id, user_id, courses(name)").in("id", ids);
      if (!ts?.length) throw new Error("Themen nicht gefunden");
      const userId = ts[0].user_id as string;
      if (ts.some((t) => t.user_id !== userId)) throw new Error("Themen verschiedener Personen");
      const fach = kurz(anzeigeName((ts[0].courses as unknown as { name: string } | null)?.name ?? ""));
      const roh = pruefeRoh(body.begriffe);
      const { data: alt, error } = await db.from("glossar").select("id, slug, begriff, synonyme, kurz, definition, faecher, themen").eq("user_id", userId);
      if (error) throw new Error(error.message);
      const { neu, geaendert } = einordnen((alt ?? []) as Eintrag[], roh, fach, ts.map((t) => t.id));
      if (neu.length) {
        const { error: e } = await db.from("glossar").insert(neu.map(({ slug, begriff, synonyme, kurz, definition, faecher, themen }) => ({ user_id: userId, slug, begriff, synonyme, kurz, definition, faecher, themen })));
        if (e) throw new Error(e.message);
      }
      for (const g of geaendert)
        await db.from("glossar").update({ synonyme: g.synonyme, faecher: g.faecher, themen: g.themen, updated_at: new Date().toISOString() }).eq("id", g.id!);
      await db.from("lernthemen").update({ glossar_at: new Date().toISOString() }).in("id", ts.map((t) => t.id));
      return NextResponse.json({ ok: true, neu: neu.length, ergaenzt: geaendert.length });
    } catch (e) {
      return NextResponse.json({ fehler: e instanceof Error ? e.message : String(e) }, { status: 400 });
    }
  }

  if (body?.aktion === "karten_holen") {
    // nächstes fertiges Thema ohne KI-Karteikarten (strikte Klausur-Reihenfolge)
    const offen = await offeneKartenThemen(db).catch(() => []);
    const erstes = offen[0];
    if (!erstes) return NextResponse.json({ thema: null });
    if (body.vor_themen) {
      const { data: w } = await db.from("lernthemen").select("klausur_am").eq("status", "wartet").lt("versuche", 3).order("klausur_am", { ascending: true, nullsFirst: false }).limit(1);
      const naechste = w?.[0]?.klausur_am;
      if (naechste && (!erstes.klausur_am || erstes.klausur_am > naechste)) return NextResponse.json({ thema: null });
    }
    await db.from("lernthemen").update({ karten_versuch: new Date().toISOString() }).eq("id", erstes.id);
    const { data: t } = await db.from("lernthemen").select("id, user_id, titel, zusammenfassung, katalog, courses(name, klausur_info)").eq("id", erstes.id).single();
    if (!t) return NextResponse.json({ thema: null });
    const { data: gl } = await db.from("glossar").select("begriff, faecher").eq("user_id", t.user_id);
    const begriffe = (gl ?? []).filter((g) => ((g.faecher ?? []) as { fach: string }[]).some((f) => f.fach === erstes.fach)).map((g) => g.begriff);
    const c = t.courses as unknown as { name: string; klausur_info: string | null } | null;
    return NextResponse.json({
      thema: {
        id: t.id,
        titel: schoenerTitel(t.titel, t.zusammenfassung),
        fach: erstes.fach,
        klausur_info: c?.klausur_info ?? "",
        zusammenfassung: t.zusammenfassung ?? "",
        katalog: ((t.katalog ?? []) as { frage: string }[]).map((k) => k.frage),
        begriffe,
      },
    });
  }

  if (body?.aktion === "karten_ergebnis") {
    try {
      const id = String(body.id ?? "");
      const karten = pruefeKiKarten(body.karten);
      const { error } = await db.from("lernthemen").update({ karten, karten_at: new Date().toISOString() }).eq("id", id);
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, karten: karten.length });
    } catch (e) {
      return NextResponse.json({ fehler: e instanceof Error ? e.message : String(e) }, { status: 400 });
    }
  }

  if (body?.aktion === "grafik_holen") {
    // nächstes fertiges Thema ohne Grafik-Lauf (strikte Klausur-Reihenfolge, Vorlesungen vor Altklausuren)
    const offen = await offeneGrafikThemen(db).catch(() => []);
    const erstes = offen[0];
    if (!erstes) return NextResponse.json({ thema: null });
    if (body.vor_themen) {
      const { data: w } = await db.from("lernthemen").select("klausur_am").eq("status", "wartet").lt("versuche", 3).order("klausur_am", { ascending: true, nullsFirst: false }).limit(1);
      const naechste = w?.[0]?.klausur_am;
      if (naechste && (!erstes.klausur_am || erstes.klausur_am > naechste)) return NextResponse.json({ thema: null });
    }
    await db.from("lernthemen").update({ grafik_versuch: new Date().toISOString() }).eq("id", erstes.id);
    const { data: t } = await db
      .from("lernthemen")
      .select("id, user_id, titel, art, zusammenfassung, katalog, aufgaben, material_id, courses(name, klausur_info)")
      .eq("id", erstes.id)
      .single();
    if (!t) return NextResponse.json({ thema: null });
    const { data: m } = await db.from("materials").select("inhalt, dateiname, storage_path, groesse").eq("id", t.material_id).maybeSingle();
    let pdf_url: string | null = null;
    if (m?.storage_path && /\.pdf$/i.test(m.dateiname ?? "") && (m.groesse ?? 0) < 25_000_000) {
      const { data } = await db.storage.from("materialien").createSignedUrl(m.storage_path, 3600);
      pdf_url = data?.signedUrl ?? null;
    }
    const { data: gl } = await db.from("glossar").select("begriff, faecher").eq("user_id", t.user_id);
    const begriffe = (gl ?? []).filter((g) => ((g.faecher ?? []) as { fach: string }[]).some((f) => f.fach === erstes.fach)).map((g) => g.begriff);
    const c = t.courses as unknown as { name: string; klausur_info: string | null } | null;
    return NextResponse.json({
      thema: {
        id: t.id,
        titel: schoenerTitel(t.titel, t.zusammenfassung),
        art: t.art,
        kurs: c?.name ?? "",
        fach: erstes.fach,
        klausur_info: klausurInfoMitGrenze(c?.klausur_info, m?.dateiname),
        zusammenfassung: t.zusammenfassung ?? "",
        katalog: t.katalog ?? [],
        aufgaben: t.aufgaben ?? [],
        text: textBisGrenze(m?.dateiname, m?.inhalt ?? ""),
        dateiname: m?.dateiname ?? "",
        pdf_url,
        // Lernlauf schneidet die Folien-PDF dann auf die Seiten 1 bis bis_folie zu
        bis_folie: stoffgrenzeFuer(m?.dateiname)?.bisFolie ?? null,
        begriffe,
      },
    });
  }

  if (body?.aktion === "grafik_upload") {
    // Upload-Links für Folien-Ausschnitte (Bucket "grafiken", Pfad <thema-id>/<datei>)
    const id = String(body.id ?? "");
    if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ fehler: "id ungültig" }, { status: 400 });
    const dateien = (Array.isArray(body.dateien) ? body.dateien : []).map(String).filter((d: string) => /^[\w-]+\.png$/.test(d)).slice(0, 12);
    const links: Record<string, string> = {};
    for (const d of dateien) {
      let r = await db.storage.from("grafiken").createSignedUploadUrl(`${id}/${d}`, { upsert: true });
      if (r.error && /not found|bucket/i.test(r.error.message)) {
        await db.storage.createBucket("grafiken", { public: false });
        r = await db.storage.from("grafiken").createSignedUploadUrl(`${id}/${d}`, { upsert: true });
      }
      if (r.data?.signedUrl) links[d] = r.data.signedUrl;
    }
    return NextResponse.json({ links });
  }

  if (body?.aktion === "grafik_ergebnis") {
    try {
      const id = String(body.id);
      const { data: t } = await db.from("lernthemen").select("zusammenfassung, katalog, aufgaben").eq("id", id).single();
      if (!t) throw new Error("Thema fehlt");
      let md = String(body.zusammenfassung ?? t.zusammenfassung ?? "");
      // Beim Einfügen darf sich am Text nichts ändern (nur grafik-Blöcke dazu)
      if (ohneGrafiken(md) !== ohneGrafiken(t.zusammenfassung)) throw new Error("Text der Zusammenfassung wurde verändert");
      // ungültige Grafiken (oder Folien ohne hochgeladenes Bild dieses Themas) raus
      let zahl = 0;
      md = md.replace(/^```grafik[^\S\n]*\n([\s\S]*?)\n```[^\S\n]*$/gm, (roh, json: string) => {
        const g = leseGrafik(json);
        if (!g || (g.typ === "folie" && !g.bild.startsWith(`${id}/`))) return "";
        zahl++;
        return roh;
      });
      md = md.replace(/\n{3,}/g, "\n\n").trim() + "\n";
      const setze = <T extends { grafik?: unknown }>(liste: T[], neu: unknown) => {
        const out = liste.map((x) => {
          const { grafik: _alt, ...rest } = x;
          return rest as T;
        });
        for (const e of Array.isArray(neu) ? (neu as { nr: number; grafik: unknown }[]) : []) {
          if (!Number.isInteger(e?.nr) || !out[e.nr] || pruefeGrafik(e.grafik).length) continue;
          const g = e.grafik as { typ: string; bild?: string };
          if (g.typ === "folie" && !String(g.bild ?? "").startsWith(`${id}/`)) continue;
          out[e.nr] = { ...out[e.nr], grafik: e.grafik };
          zahl++;
        }
        return out;
      };
      const aufgaben = setze((t.aufgaben ?? []) as Aufgabe[], body.aufgaben);
      const katalog = setze((t.katalog ?? []) as KatalogFrage[], body.katalog);
      const { error } = await db
        .from("lernthemen")
        .update({ zusammenfassung: md, aufgaben, katalog, grafik_at: new Date().toISOString(), grafik_info: { anzahl: zahl, pruefung: body.pruefung ?? null } })
        .eq("id", id);
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, grafiken: zahl });
    } catch (e) {
      return NextResponse.json({ fehler: e instanceof Error ? e.message : String(e) }, { status: 400 });
    }
  }

  if (body?.aktion === "meldungen_holen") {
    // ein Thema mit offenen Meldungen samt Fragen und Vorlesungstext
    await db.from("meldungen").update({ status: "offen" }).eq("status", "laeuft").lt("created_at", new Date(Date.now() - 3 * 3600_000).toISOString());
    const { data: m } = await db.from("meldungen").select("thema_id").eq("status", "offen").order("created_at").limit(1);
    if (!m?.length) return NextResponse.json({ thema: null });
    const themaId = m[0].thema_id;
    const { data: liste } = await db.from("meldungen").select("id, art, nr, text").eq("thema_id", themaId).eq("status", "offen");
    const { data: t } = await db.from("lernthemen").select("id, titel, art, katalog, aufgaben, zusammenfassung, material_id, courses(name, klausur_info)").eq("id", themaId).single();
    if (!t) {
      await db.from("meldungen").update({ status: "abgelehnt", antwort: "Thema gibt es nicht mehr" }).eq("thema_id", themaId);
      return NextResponse.json({ thema: null });
    }
    await db.from("meldungen").update({ status: "laeuft" }).in("id", (liste ?? []).map((x) => x.id));
    const { data: mat } = await db.from("materials").select("inhalt").eq("id", t.material_id).single();
    const c = t.courses as unknown as { name: string; klausur_info: string | null } | null;
    return NextResponse.json({
      thema: { id: t.id, titel: t.titel, kurs: c?.name ?? "", katalog: t.katalog, aufgaben: t.aufgaben, zusammenfassung: t.zusammenfassung, text: mat?.inhalt ?? "", meldungen: liste ?? [] },
    });
  }

  if (body?.aktion === "meldungen_ergebnis") {
    try {
      const id = String(body.id);
      const { data: t } = await db.from("lernthemen").select("katalog, aufgaben").eq("id", id).single();
      if (!t) throw new Error("Thema fehlt");
      const katalog = pruefeListe<KatalogFrage>(body.katalog, ["frage", "antwort"]);
      const aufgaben = pruefeListe<Aufgabe>(body.aufgaben ?? [], ["aufgabe", "loesung"]);
      // gleiche Anzahl und Reihenfolge, sonst passen die gespeicherten Antworten nicht mehr
      if (katalog.length !== (t.katalog ?? []).length || aufgaben.length !== (t.aufgaben ?? []).length) throw new Error("Anzahl der Fragen hat sich geändert");
      const alt = (t.katalog ?? []) as KatalogFrage[];
      const mitZuordnung = katalog.map((f, i) => ({ ...f, stelle_thema: alt[i]?.stelle_thema, vorlesung: f.vorlesung ?? alt[i]?.vorlesung, quelle: f.quelle ?? alt[i]?.quelle }));
      await db.from("lernthemen").update({ katalog: mitZuordnung, aufgaben }).eq("id", id);
      const antworten = Array.isArray(body.antworten) ? (body.antworten as { id: string; status?: string; antwort?: string }[]) : [];
      for (const a of antworten)
        await db
          .from("meldungen")
          .update({ status: a.status === "abgelehnt" ? "abgelehnt" : "erledigt", antwort: String(a.antwort ?? "").slice(0, 1000), erledigt_at: new Date().toISOString() })
          .eq("id", a.id)
          .eq("thema_id", id);
      await db.from("meldungen").update({ status: "erledigt", erledigt_at: new Date().toISOString() }).eq("thema_id", id).eq("status", "laeuft");
      return NextResponse.json({ ok: true });
    } catch (e) {
      await db
        .from("meldungen")
        .update({ status: "abgelehnt", antwort: `Korrektur fehlgeschlagen: ${e instanceof Error ? e.message : e}`.slice(0, 500) })
        .eq("thema_id", String(body.id))
        .eq("status", "laeuft");
      return NextResponse.json({ fehler: e instanceof Error ? e.message : String(e) }, { status: 400 });
    }
  }

  return NextResponse.json({ fehler: "unbekannte aktion" }, { status: 400 });
}

/**
 * Fächer, die eine (neue) Kapitel-Gliederung brauchen: mind. 3 fertige Themen, keine Vorlesung mehr in der Warteschlange,
 * und fertige Themen, die noch in keinem Kapitel stehen. Pro neuem Stand nur ein Versuch (gliederung_at), nach Fehlern frühestens nach 6 Stunden wieder.
 * Reihenfolge: nach Klausurtermin. Mit `alle` auch Fächer, die gerade bearbeitet werden (für das Ergebnis).
 */
async function offeneGliederungen(db: ReturnType<typeof createAdminClient>, alle = false) {
  const { data: kurse, error } = await db.from("courses").select("id, user_id, name, gliederung, gliederung_at");
  if (error) return []; // Spalte gliederung fehlt noch (Migration 0012)
  const { data: themen } = await db.from("lernthemen").select("id, titel, course_id, status, art, klausur_am, fertig_at").neq("art", "altklausur");
  const ergebnis: { id: string; name: string; kursIds: string[]; themen: string[]; bisher: unknown; klausur: string }[] = [];
  for (const u of new Set((kurse ?? []).map((k) => k.user_id))) {
    const ks = (kurse ?? []).filter((k) => k.user_id === u);
    const ts = (themen ?? []).filter((t) => ks.some((k) => k.id === t.course_id));
    const faecher = faecherBauen(ks, ts.filter((t) => t.status === "fertig"));
    for (const f of faecher) {
      const eigene = ts.filter((t) => f.kursIds.includes(t.course_id));
      const fertig = eigene.filter((t) => t.status === "fertig");
      if (fertig.length < 3) continue;
      if (!alle && eigene.some((t) => t.status === "wartet" || t.status === "laeuft")) continue;
      const k = ks.find((x) => x.id === f.id)!;
      const versuch = k.gliederung_at ? new Date(k.gliederung_at).getTime() : 0;
      const neuestes = Math.max(...fertig.map((t) => (t.fertig_at ? new Date(t.fertig_at).getTime() : 0)));
      const braucht = !f.hatGliederung || f.rest.length > 0;
      const darf = !versuch || versuch < neuestes || (!f.hatGliederung && versuch < Date.now() - 6 * 3600_000);
      if (!alle && !(braucht && darf)) continue;
      ergebnis.push({
        id: f.id,
        name: f.name,
        kursIds: f.kursIds,
        themen: fertig.map((t) => t.id),
        bisher: ks.map((x) => x.gliederung).find(Boolean) ?? null,
        klausur: eigene.map((t) => t.klausur_am).filter(Boolean).sort()[0] ?? "9999",
      });
    }
  }
  return ergebnis.sort((a, b) => a.klausur.localeCompare(b.klausur));
}

/**
 * Fächer mit Rechenstoff (VWL, Analysis, QM), die noch keine Formelsammlung haben oder bei denen seitdem neue Themen fertig wurden.
 * Keine Vorlesung mehr in der Warteschlange; nach einem Fehler frühestens 6 Stunden später. Reihenfolge: Klausurtermin.
 */
async function offeneFormeln(db: ReturnType<typeof createAdminClient>) {
  const { data: kurse, error } = await db.from("courses").select("id, user_id, name, formeln_at, formeln_versuch");
  if (error) throw new Error(error.message); // Migration 0023 fehlt noch
  const { data: themen } = await db.from("lernthemen").select("id, titel, course_id, status, art, klausur_am, fertig_at").neq("art", "altklausur");
  const out: { id: string; name: string; kursIds: string[]; themen: string[]; klausur: string }[] = [];
  const grenze = Date.now() - 6 * 3600_000;
  for (const u of new Set((kurse ?? []).map((k) => k.user_id))) {
    const ks = (kurse ?? []).filter((k) => k.user_id === u);
    const ts = (themen ?? []).filter((t) => ks.some((k) => k.id === t.course_id));
    for (const f of faecherBauen(ks, ts.filter((t) => t.status === "fertig"))) {
      if (!hatFormeln(f.name)) continue;
      const eigene = ts.filter((t) => f.kursIds.includes(t.course_id));
      const fertig = eigene.filter((t) => t.status === "fertig");
      if (fertig.length < 2 || eigene.some((t) => t.status === "wartet" || t.status === "laeuft")) continue;
      const k = ks.find((x) => x.id === f.id)!;
      const erledigt = k.formeln_at ? new Date(k.formeln_at).getTime() : 0;
      const neuestes = Math.max(...fertig.map((t) => (t.fertig_at ? new Date(t.fertig_at).getTime() : 0)));
      if (erledigt && erledigt >= neuestes) continue;
      if (k.formeln_versuch && new Date(k.formeln_versuch).getTime() > Math.max(grenze, erledigt)) continue;
      out.push({ id: f.id, name: f.name, kursIds: f.kursIds, themen: fertig.map((t) => t.id), klausur: eigene.map((t) => t.klausur_am).filter(Boolean).sort()[0] ?? "9999" });
    }
  }
  return out.sort((a, b) => a.klausur.localeCompare(b.klausur));
}

/**
 * Formelsammlungen, deren Formeln noch nicht (oder für einen älteren Stand der Altklausuren) den echten Altklausuren zugeordnet sind.
 * Nur wenn die Formelsammlung aktuell ist und keine Altklausur des Fachs mehr in Arbeit ist. Nach einem Versuch frühestens 6 Stunden später wieder.
 * mitVersuch: auch Fächer mit laufendem Versuch (zum Annehmen des Ergebnisses).
 */
async function offeneZaehlungen(db: ReturnType<typeof createAdminClient>, mitVersuch = false) {
  const { data: kurse, error } = await db.from("courses").select("id, user_id, name, formeln").not("formeln", "is", null);
  if (error) throw new Error(error.message);
  const offeneSammlungen = new Set((await offeneFormeln(db).catch(() => [])).map((f) => f.id));
  const { data: alleKurse } = await db.from("courses").select("id, user_id, name");
  const { data: themen } = await db.from("lernthemen").select("id, titel, course_id, status, art, klausur_am, fertig_at");
  const grenze = Date.now() - 6 * 3600_000;
  const out: { id: string; name: string; sammlung: Formelsammlung; klausuren: { id: string; titel: string; katalog: KatalogFrage[] }[] }[] = [];
  for (const k of kurse ?? []) {
    const sammlung = pruefeFormeln(k.formeln);
    if (!sammlung || offeneSammlungen.has(k.id) || !hatFormeln(k.name)) continue;
    if (!mitVersuch && sammlung.zaehlung_versuch && new Date(sammlung.zaehlung_versuch).getTime() > grenze) continue;
    const ks = (alleKurse ?? []).filter((x) => x.user_id === k.user_id);
    const ts = (themen ?? []).filter((t) => ks.some((x) => x.id === t.course_id));
    const fach = faecherBauen(ks, ts.filter((t) => t.status === "fertig" && t.art !== "altklausur")).find((f) => f.kursIds.includes(k.id));
    if (!fach) continue;
    // nur echte Altklausuren zählen, Übungsblätter nicht
    const alt = ts.filter((t) => fach.kursIds.includes(t.course_id) && t.art === "altklausur" && !istUebungsTitel(t.titel));
    if (!alt.length || alt.some((t) => t.status === "wartet" || t.status === "laeuft")) continue;
    const fertig = alt.filter((t) => t.status === "fertig").sort((a, b) => a.titel.localeCompare(b.titel, "de", { numeric: true }) || a.id.localeCompare(b.id));
    if (!fertig.length) continue;
    const ids = fertig.map((t) => t.id);
    if (sammlung.zaehlung && JSON.stringify(sammlung.zaehlung.ids) === JSON.stringify(ids)) continue;
    const { data: kat } = await db.from("lernthemen").select("id, katalog").in("id", ids);
    const katalog = new Map((kat ?? []).map((x) => [x.id as string, ((x.katalog ?? []) as KatalogFrage[]).slice(0, 80)]));
    out.push({ id: k.id, name: fach.name, sammlung, klausuren: fertig.map((t) => ({ id: t.id, titel: t.titel, katalog: katalog.get(t.id) ?? [] })) });
  }
  return out;
}

/**
 * Fächer mit erlaubtem Spickzettel, deren Themen alle fertig sind und die noch keinen (aktuellen) Vorschlag haben.
 * Die Formelsammlung kommt zuerst (sie ist eine Quelle). Nach einem Versuch frühestens 6 Stunden später wieder.
 */
async function offeneSpickzettel(db: ReturnType<typeof createAdminClient>) {
  const { data: kurse, error } = await db.from("courses").select("id, user_id, name, formeln_at, formeln_versuch, spickzettel_at, spickzettel_versuch");
  if (error) throw new Error(error.message); // Migration 0025 fehlt noch
  const { data: themen } = await db.from("lernthemen").select("id, titel, course_id, status, art, klausur_am, fertig_at").neq("art", "altklausur");
  const out: { id: string; name: string; kursIds: string[]; themen: string[]; klausur: string }[] = [];
  const grenze = Date.now() - 6 * 3600_000;
  for (const u of new Set((kurse ?? []).map((k) => k.user_id))) {
    const ks = (kurse ?? []).filter((k) => k.user_id === u);
    const ts = (themen ?? []).filter((t) => ks.some((k) => k.id === t.course_id));
    for (const f of faecherBauen(ks, ts.filter((t) => t.status === "fertig"))) {
      if (!hatSpickzettel(f.name)) continue;
      const eigene = ts.filter((t) => f.kursIds.includes(t.course_id));
      const fertig = eigene.filter((t) => t.status === "fertig");
      if (fertig.length < 2 || eigene.some((t) => t.status === "wartet" || t.status === "laeuft")) continue;
      const k = ks.find((x) => x.id === f.id)!;
      const neuestes = Math.max(...fertig.map((t) => (t.fertig_at ? new Date(t.fertig_at).getTime() : 0)));
      // erst die Formelsammlung (außer sie wurde schon vergeblich versucht)
      const formelnDa = k.formeln_at && new Date(k.formeln_at).getTime() >= neuestes;
      if (hatFormeln(f.name) && !formelnDa && !k.formeln_versuch) continue;
      const erledigt = k.spickzettel_at ? new Date(k.spickzettel_at).getTime() : 0;
      if (erledigt && erledigt >= neuestes) continue;
      if (k.spickzettel_versuch && new Date(k.spickzettel_versuch).getTime() > Math.max(grenze, erledigt)) continue;
      out.push({ id: f.id, name: f.name, kursIds: f.kursIds, themen: fertig.map((t) => t.id), klausur: eigene.map((t) => t.klausur_am).filter(Boolean).sort()[0] ?? "9999" });
    }
  }
  return out.sort((a, b) => a.klausur.localeCompare(b.klausur));
}

/**
 * Fertige Themen (keine Altklausuren) ohne KI-Karteikarten, nach Klausurtermin sortiert.
 * Nach einem Fehler frühestens 6 Stunden später wieder.
 */
async function offeneKartenThemen(db: ReturnType<typeof createAdminClient>) {
  const { data, error } = await db
    .from("lernthemen")
    .select("id, klausur_am, karten_versuch, courses(name)")
    .eq("status", "fertig")
    .neq("art", "altklausur")
    .is("karten_at", null)
    .order("klausur_am", { ascending: true, nullsFirst: false })
    .order("titel", { ascending: true })
    .limit(1000);
  if (error) throw new Error(error.message); // Migration 0020 fehlt noch
  const grenze = Date.now() - 6 * 3600_000;
  return (data ?? [])
    .filter((t) => !t.karten_versuch || new Date(t.karten_versuch).getTime() < grenze)
    .map((t) => ({
      id: t.id as string,
      klausur_am: t.klausur_am as string | null,
      fach: kurz(anzeigeName((t.courses as unknown as { name: string } | null)?.name ?? "")),
    }));
}

/**
 * Fertige Themen (keine Altklausuren), deren Fachbegriffe noch nicht im Glossar sind, nach Klausurtermin sortiert.
 * Nach einem Fehler frühestens 6 Stunden später wieder.
 */
async function offeneGlossarThemen(db: ReturnType<typeof createAdminClient>) {
  const { data, error } = await db
    .from("lernthemen")
    .select("id, user_id, titel, klausur_am, glossar_versuch, courses(name)")
    .eq("status", "fertig")
    .neq("art", "altklausur")
    .is("glossar_at", null)
    .order("klausur_am", { ascending: true, nullsFirst: false })
    .order("titel", { ascending: true })
    .limit(1000);
  if (error) throw new Error(error.message); // Migration 0014 fehlt noch
  const grenze = Date.now() - 6 * 3600_000;
  return (data ?? [])
    .filter((t) => !t.glossar_versuch || new Date(t.glossar_versuch).getTime() < grenze)
    .map((t) => ({
      id: t.id as string,
      user_id: t.user_id as string,
      klausur_am: t.klausur_am as string | null,
      fach: kurz(anzeigeName((t.courses as unknown as { name: string } | null)?.name ?? "")),
    }));
}

/**
 * Fertige Themen ohne Grafik-Lauf, nach Klausurtermin (innerhalb eines Termins Vorlesungen vor Altklausuren).
 * Nach einem Fehler frühestens 6 Stunden später wieder.
 */
async function offeneGrafikThemen(db: ReturnType<typeof createAdminClient>) {
  const { data, error } = await db
    .from("lernthemen")
    .select("id, user_id, titel, art, klausur_am, grafik_versuch, courses(name)")
    .eq("status", "fertig")
    .is("grafik_at", null)
    .order("klausur_am", { ascending: true, nullsFirst: false })
    .order("titel", { ascending: true })
    .limit(1000);
  if (error) throw new Error(error.message); // Migration 0015 fehlt noch
  const grenze = Date.now() - 6 * 3600_000;
  return (data ?? [])
    .filter((t) => !t.grafik_versuch || new Date(t.grafik_versuch).getTime() < grenze)
    .map((t) => ({
      id: t.id as string,
      art: t.art as string,
      klausur_am: t.klausur_am as string | null,
      fach: kurz(anzeigeName((t.courses as unknown as { name: string } | null)?.name ?? "")),
    }))
    .sort((a, b) => (a.klausur_am ?? "9999").localeCompare(b.klausur_am ?? "9999") || Number(a.art === "altklausur") - Number(b.art === "altklausur"));
}

/** Fertige Vorlesungsthemen derselben Klausur (Vorlesung und Übungsgruppe sind oft eigene Kurse) */
async function vorlesungsThemen(db: ReturnType<typeof createAdminClient>, kursId: string, klausurAm: string | null) {
  let q = db.from("lernthemen").select("id, titel").eq("status", "fertig").eq("art", "vorlesung");
  q = klausurAm ? q.or(`course_id.eq.${kursId},klausur_am.eq.${klausurAm}`) : q.eq("course_id", kursId);
  const { data } = await q;
  return (data ?? []) as { id: string; titel: string }[];
}

/** Altklausur als PDF (eingescannt bzw. Screenshots aus ILIAS) samt Lösung und der Liste der Vorlesungen zum Zuordnen */
async function altklausurDateien(db: ReturnType<typeof createAdminClient>, kursId: string, materialId: string, klausurAm: string | null) {
  const { data: mats } = await db.from("materials").select("id, ilias_id, ordner, dateiname, storage_path, groesse").eq("course_id", kursId).limit(1000);
  const termin = [...altklausurTermine(mats ?? []), ...uebungsTermine(mats ?? [])].find((x) => x.haupt.id === materialId || x.partner.some((d) => d.id === materialId));
  const dateien = termin ? [termin.haupt, ...termin.partner] : (mats ?? []).filter((x) => x.id === materialId);
  const pdfs: { dateiname: string; rolle: string; pdf_url: string }[] = [];
  for (const d of dateien) {
    const m = (mats ?? []).find((x) => x.id === d.id);
    if (!m?.storage_path || (m.groesse ?? 0) > 30_000_000) continue;
    const { data } = await db.storage.from("materialien").createSignedUrl(m.storage_path, 3600);
    if (data?.signedUrl) pdfs.push({ dateiname: m.dateiname, rolle: istLoesung(m.dateiname) || (istUebungsblatt(m) && istUebungsLoesung(m)) ? "loesung" : "klausur", pdf_url: data.signedUrl });
  }
  const vorlesungen = (await vorlesungsThemen(db, kursId, klausurAm)).map((t) => t.titel).sort((a, b) => a.localeCompare(b, "de", { numeric: true }));
  // Termin aus einer Sammeldatei (alle Klausuren in einer PDF): der Lernlauf schneidet nur dessen Seiten aus
  const ich = (mats ?? []).find((x) => x.id === materialId);
  const marke = ausschnittMarke(ich?.ilias_id);
  const ausschnitt = marke
    ? { marke, alle: (mats ?? []).filter((x) => x.storage_path === ich?.storage_path).map((x) => ausschnittMarke(x.ilias_id)).filter(Boolean) as string[] }
    : undefined;
  return { pdfs, vorlesungen, ausschnitt };
}

const MAX_ZUSATZ = 120_000;
const MAX_PDF = 3;

/**
 * Literatur zur Vorlesung und Altklausuren des Kurses.
 * Literatur passt, wenn sie dieselbe Vorlesungsnummer hat oder die Vorlesung sie zitiert (Autor + Jahr im Folientext).
 * Literatur ohne Text (eingescannt) geht als PDF-Link mit, Claude liest das PDF dann selbst.
 */
async function zusatzMaterial(
  db: ReturnType<typeof createAdminClient>,
  kursId: string,
  materialId: string,
  dateiname: string,
  vorlesung: string,
) {
  const nr = vorlesungsNr(dateiname);
  const { data: alle } = await db
    .from("materials")
    .select("id, ordner, dateiname, hat_text, storage_path, groesse")
    .eq("course_id", kursId)
    .limit(1000);
  const altklausur = (x: { ordner: string | null; dateiname: string }) =>
    /klausur|exam|probeklausur/i.test(`${x.ordner ?? ""} ${x.dateiname}`) && !istNebenmaterial(`${x.ordner ?? ""} ${x.dateiname}`);
  const handout = (x: { ordner: string | null; dateiname: string }) => handoutPasst(dateiname, x);
  const autoren = (alle ?? []).map((x) => autorJahr(x.dateiname)?.autor).filter(Boolean);
  const eindeutig = (d: string) => autoren.filter((a) => a === autorJahr(d)?.autor).length === 1;
  const passend = (alle ?? []).filter((x) => {
    if (x.id === materialId || !/\.pdf$|\.txt$|\.pptx$/i.test(x.dateiname)) return false;
    if (altklausur(x)) return !!x.hat_text && (x.groesse ?? 0) > 0;
    if (handout(x)) return true;
    if (istHauptdatei(x.dateiname)) return false;
    return (nr !== null && vorlesungsNr(x.dateiname) === nr) || wirdZitiert(x.dateiname, vorlesung, eindeutig(x.dateiname));
  });
  // Folien-Handouts zuerst, dann Literatur, dann Altklausuren
  passend.sort((a, b) => Number(altklausur(a)) - Number(altklausur(b)) || Number(handout(b)) - Number(handout(a)));
  const ergebnis: { art: string; dateiname: string; text?: string; pdf_url?: string }[] = [];
  let platz = MAX_ZUSATZ;
  let pdfs = 0;
  for (const x of passend.slice(0, 10)) {
    if (x.hat_text) {
      if (platz < 2000) continue;
      const { data } = await db.from("materials").select("inhalt").eq("id", x.id).single();
      const text = textBisGrenze(x.dateiname, data?.inhalt ?? "").slice(0, Math.min(platz, 60_000));
      platz -= text.length;
      ergebnis.push({ art: altklausur(x) ? "altklausur" : handout(x) ? "folien" : "literatur", dateiname: x.dateiname, text });
    } else if (pdfs < MAX_PDF && /\.pdf$/i.test(x.dateiname) && (x.groesse ?? 0) < 25_000_000) {
      const { data } = await db.storage.from("materialien").createSignedUrl(x.storage_path, 3600);
      if (!data?.signedUrl) continue;
      pdfs++;
      ergebnis.push({ art: "literatur", dateiname: x.dateiname, pdf_url: data.signedUrl });
    }
  }
  return ergebnis;
}

/**
 * Hält die Übungs-Themen in Ordnung:
 * 1. Themen der Art „altklausur“, deren Datei gar keine Klausur ist (z. B. Literatur aus „nicht klausurrelevant“), fliegen raus.
 * 2. In Kursen, deren Altklausuren schon aufbereitet werden, kommen auch die Übungsblätter dazu (je Blatt ein Thema, Lösung als Partner).
 */
async function uebungsblaetterPflegen(db: ReturnType<typeof createAdminClient>) {
  const { data: themen } = await db.from("lernthemen").select("id, user_id, course_id, material_id, klausur_am, titel, materials(ordner, dateiname, ilias_id)").eq("art", "altklausur").limit(2000);
  // Folien „Fragen zur Klausur“ sind eine Vorlesung, keine Altklausur: umbenennen und zur Vorlesung machen (Fragen bleiben erhalten)
  const fragenFolien = (themen ?? []).filter((t) => istKlausurFragenFolie((t.materials as unknown as { dateiname?: string } | null)?.dateiname ?? ""));
  for (const t of fragenFolien) {
    const m = t.materials as unknown as { dateiname: string };
    await db.from("lernthemen").update({ art: null, titel: klausurFragenTitel(m.dateiname) }).eq("id", t.id);
  }
  const falsch = (themen ?? []).filter((t) => {
    const m = t.materials as unknown as { ordner: string | null; dateiname: string; ilias_id: string | null } | null;
    return m && !fragenFolien.includes(t) && !istCotutor(m) && !istAltklausur(m) && !istUebungsblatt(m);
  });
  if (falsch.length) await db.from("lernthemen").delete().in("id", falsch.map((t) => t.id));
  // CoTutor-Themen sind keine Klausurdateien: sie lösen kein Nachziehen von Übungsblättern oder Folien aus
  const echte = (themen ?? []).filter((t) => !falsch.includes(t) && !fragenFolien.includes(t) && !istUebungsTitel(t.titel) && !istCotutor((t.materials ?? {}) as { ordner?: string | null; ilias_id?: string | null }));
  for (const kursId of new Set(echte.map((t) => t.course_id))) {
    const vorlage = echte.find((t) => t.course_id === kursId)!;
    const { data: mats } = await db.from("materials").select("id, course_id, ordner, dateiname, hat_text").eq("course_id", kursId).limit(1000);
    // Später dazugekommene Altklausuren und Übungsblätter: je Termin/Blatt ein Thema, außer eine seiner Dateien hat schon eins
    const { data: lt } = await db.from("lernthemen").select("material_id").eq("course_id", kursId);
    const belegt = new Set((lt ?? []).map((t) => t.material_id));
    const termine = [...uebungsTermine(mats ?? []), ...altklausurTermine(mats ?? [])].filter((t) => ![t.haupt, ...t.partner].some((d) => belegt.has(d.id)));
    if (termine.length)
      await db.from("lernthemen").upsert(
        termine.map((t) => ({ user_id: vorlage.user_id, material_id: t.haupt.id, course_id: kursId, titel: t.titel, klausur_am: vorlage.klausur_am, art: "altklausur" })),
        { onConflict: "user_id,material_id", ignoreDuplicates: true },
      );
    // Später hochgeladene Foliensätze (z. B. „Kapitel 36“), deren Nummer nicht vorn im Dateinamen steht
    const folien = (mats ?? []).filter((m) => istFolienDatei(m) && !belegt.has(m.id));
    if (folien.length) await themenAnlegen(db, vorlage.user_id, folien, vorlage.klausur_am).catch(() => 0);
  }
}

/**
 * Lernmodul-Themen neu schreiben lassen, wenn nach ihrer Fertigstellung Folien-Handouts dazugekommen sind
 * (QM: die Archive wurden erst später entpackt, die Lernmodul-Texte allein sind dünn).
 * Erst wenn kein Thema mit früherer Klausur mehr wartet, damit das alte Material nicht tagelang fehlt,
 * dann alle betroffenen Themen des Kurses auf einmal (Formelsammlung und Spickzettel entstehen danach einmal neu).
 */
async function handoutAuffrischen(db: ReturnType<typeof createAdminClient>) {
  const { data: themen } = await db.from("lernthemen").select("id, user_id, course_id, material_id, status, art, klausur_am, fertig_at, materials(dateiname)");
  const lm = (themen ?? []).filter((t) => t.status === "fertig" && t.art !== "altklausur" && t.fertig_at && istLernmodul((t.materials as unknown as { dateiname: string } | null)?.dateiname ?? ""));
  for (const kursId of new Set(lm.map((t) => t.course_id))) {
    const eigene = lm.filter((t) => t.course_id === kursId);
    const klausur = eigene.map((t) => t.klausur_am).filter(Boolean).sort()[0] as string | undefined;
    const frueher = (themen ?? []).some((t) => t.user_id === eigene[0].user_id && (t.status === "wartet" || t.status === "laeuft") && t.course_id !== kursId && (!klausur || (t.klausur_am && t.klausur_am < klausur)));
    if (frueher) continue;
    const { data: mats } = await db.from("materials").select("ordner, dateiname, hat_text, updated_at").eq("course_id", kursId).like("ordner", "%Handout%").limit(500);
    const alt = eigene.filter((t) => {
      const name = (t.materials as unknown as { dateiname: string }).dateiname;
      return (mats ?? []).some((m) => m.hat_text && handoutPasst(name, m) && new Date(m.updated_at).getTime() > new Date(t.fertig_at!).getTime());
    });
    if (alt.length) await db.from("lernthemen").update({ status: "wartet", versuche: 0, fehler: null }).in("id", alt.map((t) => t.id));
  }
}

/**
 * Stoffgrenzen (lib/stoffgrenze.ts): Themen, die vor dem Eintragen der Grenze fertig wurden, einmal neu erstellen lassen,
 * vorgezogen (sofort), damit das Material nur kurz fehlt. Karteikarten und Grafiken entstehen danach aus der neuen Zusammenfassung neu.
 */
async function stoffgrenzenAnwenden(db: ReturnType<typeof createAdminClient>) {
  for (const g of STOFFGRENZEN) {
    const { data: mats } = await db.from("materials").select("id").ilike("dateiname", g.dateiLike).limit(50);
    if (!mats?.length) continue;
    await db
      .from("lernthemen")
      .update({ status: "wartet", sofort: true, versuche: 0, fehler: null, titel: g.titel, karten_at: null, grafik_at: null })
      .in("material_id", mats.map((m) => m.id))
      .eq("status", "fertig")
      .lt("fertig_at", g.seit);
  }
}

/** Klausurtermine der wartenden Themen aus Portal2 auffrischen, damit die Reihenfolge stimmt, wenn sich ein Termin ändert. */
async function klausurTermineAktualisieren(db: ReturnType<typeof createAdminClient>) {
  const { data } = await db.from("lernthemen").select("user_id, course_id, courses(name)").eq("status", "wartet");
  const kurse = new Map<string, { user_id: string; course_id: string; name: string }>();
  for (const t of data ?? []) kurse.set(t.course_id, { user_id: t.user_id, course_id: t.course_id, name: (t.courses as unknown as { name: string } | null)?.name ?? "" });
  const nutzer = [...new Set([...kurse.values()].map((k) => k.user_id))];
  for (const u of nutzer) {
    const jetzt = new Date();
    const { termine } = await ladeTermine(db, jetzt, new Date(jetzt.getTime() + 200 * 86400_000), u);
    const klausuren = termine.filter(istKlausur);
    for (const k of [...kurse.values()].filter((x) => x.user_id === u)) {
      const datum = klausurFuer(k.name, klausuren)?.start.toISOString() ?? null;
      // nur setzen, wenn Portal2 einen Termin kennt (sonst bleibt ein manuell gesetzter Termin stehen)
      if (datum) await db.from("lernthemen").update({ klausur_am: datum }).eq("course_id", k.course_id).eq("status", "wartet");
    }
  }
}
