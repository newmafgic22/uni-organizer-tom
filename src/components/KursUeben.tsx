"use client";
// „Kurs üben“: Auswahl oben (Dropdowns), direkt darunter die Fragen. Logik in src/lib/kursUeben.ts.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Abfrage, type Bewertung, type Karte } from "@/components/Abfrage";
import { MehrfachDropdown, Schalter, type MehrfachEintrag, type MehrfachGruppe } from "@/components/Auswahl";
import { FokusKnopf } from "@/components/LernHinweise";
import { kursKarten } from "@/app/lernen/wiederholen/actions";
import {
  AFB_TEXT,
  afbText,
  DIM_TEXT,
  MATERIAL_TEXT,
  OHNE,
  REIHENFOLGE,
  STAND_TEXT,
  TYP_TEXT,
  irgendwasGefiltert,
  kapitelGruppen,
  kapitelText,
  leereAuswahl,
  nachAntwort,
  runde,
  schluessel,
  schwaechenAuswahl,
  vorhanden,
  zaehlen,
  type Auswahl,
  type Dim,
  type KursFrage,
} from "@/lib/kursUeben";

const PAKET = 20;

export type KursUebenDaten = {
  /** Themen (Index = KursFrage.t) */
  themen: string[];
  /** Vorlesungen des Fachs (Index als String = KursFrage.v) */
  vorlesungen: { titel: string; kurz: string }[];
  /** Kapitel der Fach-Gliederung, themen = Vorlesungs-Indizes als String */
  kapitel: { nr: number; titel: string; themen: string[] }[];
  fragen: KursFrage[];
  /** Reihenfolge der ersten Runde (Indizes in fragen) und die ersten Karten */
  start: { reihenfolge: number[]; karten: Record<string, Karte | null> };
};

type Runde = { nr: number; liste: KursFrage[] };

export function KursUeben({ daten, schwach = false, kursId }: { daten: KursUebenDaten; schwach?: boolean; kursId: string }) {
  const [fragen, setFragen] = useState(daten.fragen);
  const [auswahl, setAuswahl] = useState<Auswahl>(() => (schwach ? schwaechenAuswahl() : leereAuswahl()));
  const [mischen, setMischen] = useState(true);
  const [rundeJetzt, setRunde] = useState<Runde>(() => ({ nr: 0, liste: daten.start.reihenfolge.map((i) => daten.fragen[i]) }));
  const [cache, setCache] = useState<Record<string, Karte | null>>(daten.start.karten);
  const [fehler, setFehler] = useState(false);
  const unterwegs = useRef(new Set<string>());
  // Antworten dieser Runde: wirken erst ab der nächsten Runde (Fragen fallen nicht mitten in der Runde raus)
  const antworten = useRef(new Map<string, Bewertung>());

  const key = useCallback((f: KursFrage) => schluessel(daten.themen[f.t], f.nr), [daten.themen]);

  // ---- Auswahl-Einträge ----
  const verf = useMemo(() => vorhanden(fragen), [fragen]);
  const z = useMemo(() => zaehlen(fragen, auswahl), [fragen, auswahl]);
  const vlListe = useMemo(() => daten.vorlesungen.map((_, i) => String(i)), [daten.vorlesungen]);
  const gruppen = useMemo(() => kapitelGruppen(daten.kapitel, vlListe, verf.vorlesung), [daten.kapitel, vlListe, verf.vorlesung]);
  const vlName = (v: string) => (v === OHNE ? "Ohne Vorlesung" : (daten.vorlesungen[Number(v)]?.titel ?? "?"));
  const vlKurz = (v: string) => (v === OHNE ? "ohne Vorlesung" : (daten.vorlesungen[Number(v)]?.kurz ?? "?"));
  const gewaehlt = (d: Dim) => new Set([...verf[d]].filter((w) => !auswahl[d].has(w)));
  const gruppeTitel = (nr: number | null, titel: string) => (nr === null ? titel : `${nr}. ${titel}`);

  // ---- Runden ----
  const laden = useCallback(
    async (liste: KursFrage[], bis: number, bekannt: Record<string, Karte | null>) => {
      const fehlend: string[] = [];
      for (const f of liste.slice(0, bis)) {
        const k = key(f);
        if (!(k in bekannt) && !unterwegs.current.has(k)) fehlend.push(k);
      }
      if (!fehlend.length) return;
      fehlend.forEach((k) => unterwegs.current.add(k));
      try {
        const neu = await kursKarten(fehlend);
        setFehler(false);
        setCache((c) => ({ ...c, ...Object.fromEntries(fehlend.map((k) => [k, neu[k] ?? null])) }));
      } catch {
        setFehler(true);
      } finally {
        fehlend.forEach((k) => unterwegs.current.delete(k));
      }
    },
    [key],
  );

  const neueRunde = useCallback(
    (a: Auswahl, m: boolean) => {
      // Lernstand aus dieser Runde übernehmen
      let liste = fragen;
      if (antworten.current.size) {
        let rang = fragen.length;
        liste = fragen.map((f) => {
          const b = antworten.current.get(key(f));
          return b ? nachAntwort(f, b, rang++) : f;
        });
        antworten.current.clear();
        setFragen(liste);
      }
      const r = runde(liste, a, m);
      setRunde((alt) => ({ nr: alt.nr + 1, liste: r }));
      setFehler(false);
      laden(r, PAKET, cache);
    },
    [fragen, key, laden, cache],
  );

  const aendern = (a: Auswahl) => {
    setAuswahl(a);
    neueRunde(a, mischen);
  };
  const setzeDim = (d: Dim, neu: Set<string>) => aendern({ ...auswahl, [d]: new Set([...verf[d]].filter((w) => !neu.has(w))) });

  // ---- Karten der Runde: alles, was am Stück geladen ist ----
  const { karten, weg } = useMemo(() => {
    const out: Karte[] = [];
    let weg = 0;
    for (const f of rundeJetzt.liste) {
      const k = key(f);
      if (!(k in cache)) break;
      const c = cache[k];
      if (c) out.push(c);
      else weg++;
    }
    return { karten: out, weg };
  }, [rundeJetzt, cache, key]);
  const gesamt = rundeJetzt.liste.length - weg;

  const nachladen = useCallback(() => laden(rundeJetzt.liste, karten.length + weg + PAKET, cache), [laden, rundeJetzt, karten.length, weg, cache]);
  // erste Karten der Runde laden (falls noch nicht da)
  useEffect(() => {
    if (karten.length === 0 && gesamt > 0) nachladen();
  }, [karten.length, gesamt, nachladen]);

  const beiAntwort = useCallback((k: Karte, b: Bewertung) => {
    if (k.themaId && k.nr !== undefined) antworten.current.set(schluessel(k.themaId, k.nr), b);
  }, []);

  // ---- Dropdowns: nur, was es in diesem Fach gibt und was etwas unterscheidet ----
  const dropdowns: React.ReactNode[] = [];
  const vlEintrag = (v: string): MehrfachEintrag => ({ id: v, text: vlName(v), kurz: vlKurz(v), anzahl: z.je.vorlesung.get(v) ?? 0 });
  const kapitelSumme = (vls: string[]) => vls.reduce((s, v) => s + (z.je.vorlesung.get(v) ?? 0), 0);
  if (daten.kapitel.length && gruppen.length >= 2)
    dropdowns.push(
      <MehrfachDropdown
        key="kapitel"
        name={DIM_TEXT.kapitel}
        eintraege={gruppen.map((g) => ({
          id: `k${g.nr ?? "ohne"}`,
          text: gruppeTitel(g.nr, g.titel),
          kurz: g.nr === null ? g.titel : `Kapitel ${g.nr}`,
          werte: g.vorlesungen,
          anzahl: kapitelSumme(g.vorlesungen),
        }))}
        gewaehlt={gewaehlt("vorlesung")}
        onChange={(neu) => setzeDim("vorlesung", neu)}
        zusammenfassung={kapitelText(gruppen, auswahl.vorlesung)}
        breite={360}
      />,
    );
  if (verf.vorlesung.size >= 2) {
    const mitGruppen = daten.kapitel.length > 0 && gruppen.length >= 2;
    const g: MehrfachGruppe[] = gruppen.map((x) => ({
      id: String(x.nr ?? "ohne"),
      titel: gruppeTitel(x.nr, x.titel),
      kurz: x.nr === null ? x.titel : `Kapitel ${x.nr}`,
      eintraege: x.vorlesungen.map(vlEintrag),
    }));
    dropdowns.push(
      <MehrfachDropdown
        key="vorlesung"
        name={DIM_TEXT.vorlesung}
        {...(mitGruppen ? { gruppen: g } : { eintraege: g.flatMap((x) => x.eintraege) })}
        gewaehlt={gewaehlt("vorlesung")}
        onChange={(neu) => setzeDim("vorlesung", neu)}
        breite={420}
      />,
    );
  }
  const texte: Record<Exclude<Dim, "vorlesung">, Record<string, string>> = { material: MATERIAL_TEXT, afb: AFB_TEXT, typ: TYP_TEXT, stand: STAND_TEXT };
  for (const d of ["material", "afb", "typ", "stand"] as const) {
    const werte = REIHENFOLGE[d].filter((w) => verf[d].has(w));
    if (werte.length < 2) continue;
    dropdowns.push(
      <MehrfachDropdown
        key={d}
        name={DIM_TEXT[d]}
        eintraege={werte.map((w) => ({ id: w, text: texte[d][w], kurz: d === "stand" || d === "typ" ? texte[d][w].toLowerCase().replace("multiple choice", "Multiple Choice") : texte[d][w], anzahl: z.je[d].get(w) ?? 0 }))}
        gewaehlt={gewaehlt(d)}
        onChange={(neu) => setzeDim(d, neu)}
        zusammenfassung={d === "afb" ? afbText(werte, auswahl.afb) : undefined}
      />,
    );
  }
  const gefiltert = irgendwasGefiltert(auswahl, verf);
  const zuruecksetzen = () => aendern(leereAuswahl());

  return (
    <div className="flex flex-col gap-3">
      <section aria-label="Fragen auswählen" className="flex flex-col gap-2">
        {dropdowns.length > 0 && (
          // Handy: eine waagerecht scrollbare Zeile statt bis zu fünf Zeilen; ab sm umbrechen
          <div className="-mx-4 -my-1 flex items-center gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:my-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:py-0 [&>*]:shrink-0">{dropdowns}</div>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span aria-live="polite" className="text-zinc-500">
            <b className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">{z.gesamt.toLocaleString("de-DE")}</b> von {fragen.length.toLocaleString("de-DE")} Fragen
          </span>
          {gefiltert && (
            <button type="button" onClick={zuruecksetzen} className="tippflaeche rounded-lg px-1.5 py-1 font-medium text-accent-700 hover:bg-accent-50 dark:text-accent-300 dark:hover:bg-accent-500/15">
              Zurücksetzen
            </button>
          )}
          <span className="ml-auto flex items-center gap-2">
            <Schalter
              an={mischen}
              onChange={(m) => {
                setMischen(m);
                neueRunde(auswahl, m);
              }}
              text="Mischen"
              titel="Innerhalb von fällig, neu und Rest zufällig mischen (fällige bleiben vorn)"
            />
            <FokusKnopf />
          </span>
        </div>
      </section>

      {fehler && (
        <p className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-400 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
          Die nächsten Fragen konnten nicht geladen werden{typeof navigator !== "undefined" && !navigator.onLine ? " (offline)" : ""}.
          <button type="button" className="font-semibold underline" onClick={() => (setFehler(false), nachladen())}>
            Nochmal versuchen
          </button>
        </p>
      )}

      {gesamt === 0 ? (
        <div className="karte flex flex-col items-start gap-2">
          <p className="font-medium">{fragen.length ? "Keine Frage passt zu dieser Auswahl." : "Für dieses Fach gibt es noch keine Fragen."}</p>
          {fragen.length > 0 && (
            <>
              <p className="text-sm text-zinc-500">Wähl in den Menüs oben mehr aus, oder fang mit allen Fragen neu an.</p>
              {gefiltert && (
                <button type="button" className="knopf" onClick={zuruecksetzen}>
                  Auswahl zurücksetzen
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        <Abfrage
          key={rundeJetzt.nr}
          kursId={kursId}
          karten={karten}
          gesamt={gesamt}
          nachladen={nachladen}
          beiAntwort={beiAntwort}
          ende={
            <button type="button" className="knopf" onClick={() => neueRunde(auswahl, mischen)}>
              Nächste Runde
            </button>
          }
        />
      )}
    </div>
  );
}
