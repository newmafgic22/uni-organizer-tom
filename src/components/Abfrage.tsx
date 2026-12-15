"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { antwortSpeichern, lernzeitPlus, probeAntwortSpeichern } from "@/app/lernen/actions";
import { StelleKnopf, MeldenKnopf, ErklaerKnopf } from "@/components/FrageWerkzeuge";
import { ausstehendSenden, merkeAusstehend } from "@/lib/offline";
import { Ring } from "@/components/Ring";
import type { KiErgebnis } from "@/lib/bewerten";
import { PartnerPunkt } from "@/components/PartnerPunkt";
import { FokusKnopf } from "@/components/LernHinweise";
import { Schalter, Segment } from "@/components/Auswahl";
import { zahlRichtig, zahlText } from "@/lib/gvwlProbeklausuren";
import { kreuzPunkte, stufeFuer } from "@/lib/simulation";

export type Option = { text: string; richtig: boolean; erklaerung?: string; html?: string; erklaerungHtml?: string };

export type Karte = {
  frage: string;
  antwort: string;
  afb: number;
  optionen?: Option[];
  /** Rechenweg in Schritten (sonst wird die Antwort zeilenweise aufgedeckt, wenn sie mehrere Zeilen hat) */
  schritte?: string[];
  tipp?: string;
  /** Überschrift der Zusammenfassung, in der das erklärt wird (vom Lernlauf) */
  abschnitt?: string;
  /** Herkunft, z. B. "Altklausur 2019 T1, Aufgabe 4" */
  quelle?: string;
  /** beim Wiederholen über mehrere Themen: Herkunft der Karte */
  themaId?: string;
  nr?: number;
  thema?: string;
  kursId?: string;
  /** Thema, dessen Zusammenfassung das erklärt (bei Altklausuren die passende Vorlesung) */
  stelleThemaId?: string;
  art?: "katalog" | "aufgabe";
  /** vom Server fertig gesetztes HTML (Formeln, Fettdruck) */
  h?: { frage: string; antwort: string; schritte?: string[]; tipp?: string; grafik?: string };
  /** Grafik zur Lösung (z. B. Marktdiagramm), siehe src/lib/grafik.ts */
  grafik?: unknown;
  /** Rechenaufgabe: nur die Zahl ins Lösungsfeld, automatisch bewertet (mit Rundungstoleranz) */
  zahl?: { wert: number; toleranz?: number };
  /** MC mit genau einer richtigen Antwort (wie in der GVWL-Klausur): nur ein Kreuz, kein „teilweise“ */
  einzeln?: boolean;
  /** Kreuz-Aufgabe (Bildungspsychologie): Zahl der richtigen Antworten steht dabei, 1 Punkt je richtigem Kreuz, zu viele Kreuze = 0 */
  kreuze?: boolean;
  /** Punkte der Aufgabe in festen Klausuren (sonst 1) */
  punkte?: number;
  /** Aufgabe einer festen Probeklausur ("gvwl:3"): zählt wie eine normale Frage, ohne Lernthema */
  festKlausur?: string;
};

const AFB = ["", "AFB I", "AFB II", "AFB III"];
export type Bewertung = "richtig" | "teilweise" | "falsch";
type Pruefung = { status: "laeuft" } | { status: "fertig"; e: KiErgebnis } | { status: "fehler"; fehler: string };
const BEWERTUNG_TEXT: Record<Bewertung, string> = { richtig: "✓ Gewusst", teilweise: "~ Teilweise", falsch: "✗ Nicht gewusst" };

export function Abfrage({
  themaId,
  kursId,
  karten,
  ende,
  zeitMin,
  bestehen,
  fest,
  gesamt,
  nachladen,
  beiAntwort,
<<<<<<< HEAD
  filter: mitFilter = true,
=======
>>>>>>> origin/main
}: {
  themaId?: string;
  kursId?: string;
  karten: Karte[];
  ende?: ReactNode;
  /** Probeklausur: Zeitlimit in Minuten */
  zeitMin?: number;
  /** Probeklausur: Bestehensgrenze in Prozent */
  bestehen?: number;
  /** feste Klausur: Reihenfolge von Aufgaben und Antworten nicht mischen */
  fest?: boolean;
  /**
   * Auswahl und Reihenfolge kommen von außen („Kurs üben“): so viele Fragen hat die Runde insgesamt.
   * `karten` darf dann nach und nach wachsen (nachladen wird kurz vor dem Ende der geladenen Karten gerufen).
   */
  gesamt?: number;
  nachladen?: () => void;
  /** nach jeder Bewertung (z. B. um den Lernstand für die nächste Runde zu merken) */
  beiAntwort?: (k: Karte, b: Bewertung) => void;
<<<<<<< HEAD
  /** false: keine Filter (Boss-Kampf, Stärken-Duell); Mischen und Fokus bleiben */
  filter?: boolean;
=======
>>>>>>> origin/main
}) {
  const extern = gesamt !== undefined;
  const probe = zeitMin !== undefined;
  const [startZeit] = useState(() => Date.now());
  const [rest, setRest] = useState(zeitMin ? zeitMin * 60 : 0);
  const [filter, setFilter] = useState(0);
  // Standard: gemischt. Gemischt wird erst im Browser (seed), damit Server- und Browser-Ansicht beim Laden gleich sind.
  const [mischen, setMischen] = useState(!fest && !extern);
  // „Runde beenden“ (bei großen Runden ohne Obergrenze)
  const [beendet, setBeendet] = useState(false);
  const [seed, setSeed] = useState(0);
  useEffect(() => setSeed(Math.floor(Math.random() * 2 ** 31) + 1), []);
  const [nurIdx, setNurIdx] = useState<number[] | null>(null);
  const [pos, setPos] = useState(0);
  const [offen, setOffen] = useState(false);
  const [schritt, setSchritt] = useState(0);
  const [tippOffen, setTippOffen] = useState(false);
  const [ergebnis, setErgebnis] = useState<Record<number, Bewertung>>({});
  // erreichte Punkte je Karte (feste Klausuren haben Aufgaben mit mehreren Punkten)
  const [erreicht, setErreicht] = useState<Record<number, number>>({});
  const [nurMc, setNurMc] = useState(false);
  const [gewaehlt, setGewaehlt] = useState<number[]>([]);
  const [offline, setOffline] = useState(0);
  const [zug, setZug] = useState(0);
  // Eigene Antwort (freiwillig) und KI-Prüfung dazu
  const [eingabe, setEingabe] = useState("");
  const [pruefung, setPruefung] = useState<Pruefung | null>(null);
  const kartenZaehler = useRef(0);
  // Antwortfeld nur zeigen, wenn die KI-Prüfung eingerichtet ist
  const [kiDa, setKiDa] = useState(false);
  useEffect(() => {
    fetch("/api/bewerten")
      .then((r) => r.json())
      .then((j) => setKiDa(Boolean(j.ki)))
      .catch(() => {});
  }, []);
  const mcAnzahl = karten.filter((x) => x.optionen).length;
  // Filter nur, wo sie etwas unterscheiden: AFB bei mehreren Stufen und genug Fragen, „Nur MC“ bei gemischten Typen
  const afbStufen = [1, 2, 3].filter((a) => karten.some((x) => x.afb === a));
  const zeigeAfb = mitFilter && afbStufen.length >= 2 && karten.length >= 6;
  const zeigeMc = mitFilter && mcAnzahl > 0 && mcAnzahl < karten.length;

  const liste = useMemo(() => {
    const zufall = zufallsZahlen(seed);
    const l = karten
      .map((k, i) => ({ ...k, nr: k.nr ?? i, idx: i, optionen: k.optionen && seed && !fest ? mische(k.optionen, zufall) : k.optionen }))
      .filter((k) => (!filter || k.afb === filter) && (!nurMc || k.optionen) && (!nurIdx || nurIdx.includes(k.idx)));
    return mischen && seed ? mische(l, zufall) : l;
  }, [karten, filter, mischen, nurMc, seed, nurIdx, fest]);
  const k = liste[pos];
  // von außen gesteuert: noch nicht geladene Fragen der Runde (nicht bei „Nur die falschen nochmal“)
  const fehlt = extern && nurIdx === null ? Math.max(0, gesamt - karten.length) : 0;
  const fertig = beendet || (pos >= liste.length && fehlt === 0);
  const laedt = !fertig && pos >= liste.length;
  const rundeGesamt = liste.length + fehlt;
  useEffect(() => {
    if (fehlt > 0 && liste.length - pos <= 5) nachladen?.();
  }, [fehlt, pos, liste.length, nachladen]);

  // Schritte: eigene Schritte vom Lernlauf, sonst bei mehrzeiligen Rechenwegen zeilenweise aufdecken
  const schritte = useMemo(() => {
    if (!k || k.optionen || k.zahl) return [] as string[];
    if (k.h?.schritte?.length) return k.h.schritte;
    return [];
  }, [k]);

  // ---- Lernzeit: Zeit zwischen zwei Bewertungen (max. 2 Minuten) zählt für den Kurs der Karte ----
  const letzte = useRef(Date.now());
  const zeitProKurs = useRef(new Map<string, number>());
  const zeitSenden = useCallback(() => {
    for (const [kurs, sek] of zeitProKurs.current) if (sek >= 5) lernzeitPlus(kurs, Math.min(sek, 600)).catch(() => {});
    zeitProKurs.current.clear();
  }, []);
  useEffect(() => {
    const id = setInterval(zeitSenden, 60_000);
    const weg = () => document.visibilityState === "hidden" && zeitSenden();
    document.addEventListener("visibilitychange", weg);
    return () => (clearInterval(id), document.removeEventListener("visibilitychange", weg), zeitSenden());
  }, [zeitSenden]);

  // Antworten, die offline nicht ankamen, nachreichen
  useEffect(() => {
    const los = () => ausstehendSenden((t, a, n, afb, b) => antwortSpeichern(t, a, n, afb, b)).then((rest) => setOffline(rest));
    los();
    window.addEventListener("online", los);
    return () => window.removeEventListener("online", los);
  }, []);

  useEffect(() => {
    if (!probe || fertig) return;
    const id = setInterval(() => {
      const r = Math.max(0, Math.round((zeitMin! * 60_000 - (Date.now() - startZeit)) / 1000));
      setRest(r);
      if (r === 0) setPos(liste.length); // Zeit um → Abgabe
    }, 1000);
    return () => clearInterval(id);
  }, [probe, fertig, zeitMin, startZeit, liste.length]);

  const werte = liste.map((x) => ergebnis[x.idx]).filter(Boolean) as Bewertung[];
  const gesamtMax = liste.reduce((s, x) => s + (x.punkte ?? 1), 0);
  const punkte = liste.reduce((s, x) => s + (ergebnis[x.idx] ? (erreicht[x.idx] ?? 0) : 0), 0);
  const prozent = gesamtMax ? Math.round((punkte / gesamtMax) * 100) : 0;
  const proThema = new Map<string, { p: number; n: number }>();
  for (const x of liste) {
    if (!x.thema || !ergebnis[x.idx]) continue;
    const t = proThema.get(x.thema) ?? { p: 0, n: 0 };
    t.n += x.punkte ?? 1;
    t.p += erreicht[x.idx] ?? 0;
    proThema.set(x.thema, t);
  }
  const falsche = liste.filter((x) => ergebnis[x.idx] && ergebnis[x.idx] !== "richtig");

  const neueRunde = useCallback((idx: number[] | null = null) => {
    setNurIdx(idx);
    setBeendet(false);
    setPos(0);
    setErgebnis({});
    setErreicht({});
    setOffen(false);
    setGewaehlt([]);
    setSchritt(0);
    setTippOffen(false);
    setEingabe("");
    setPruefung(null);
    kartenZaehler.current++;
    setSeed(Math.floor(Math.random() * 2 ** 31) + 1);
  }, []);

  const bewerten = useCallback(
    (b: Bewertung) => {
      if (!k) return;
      setErgebnis((e) => ({ ...e, [k.idx]: b }));
      beiAntwort?.(k, b);
      const max = k.punkte ?? 1;
      const p = k.kreuze && k.optionen ? kreuzPunkte(k.optionen, gewaehlt) : max * (b === "richtig" ? 1 : b === "teilweise" ? 0.5 : 0);
      setErreicht((e) => ({ ...e, [k.idx]: p }));
      const kurs = k.kursId ?? kursId;
      if (kurs) {
        const sek = Math.min((Date.now() - letzte.current) / 1000, 120);
        zeitProKurs.current.set(kurs, (zeitProKurs.current.get(kurs) ?? 0) + sek);
      }
      letzte.current = Date.now();
      const tid = k.themaId ?? themaId;
      const art = k.art ?? "katalog";
      if (tid)
        antwortSpeichern(tid, art, k.nr, k.afb, b)
          .then((r) => {
            if (!r?.ok) throw new Error();
            window.dispatchEvent(new CustomEvent("spiel-antwort", { detail: r }));
          })
          .catch(() => {
            merkeAusstehend({ themaId: tid, art, nr: k.nr, afb: k.afb, bewertung: b });
            setOffline((n) => n + 1);
          });
      else if (k.festKlausur)
        probeAntwortSpeichern(k.festKlausur, k.nr, kurs ?? null, b)
          .then((r) => {
            if (r?.ok) window.dispatchEvent(new CustomEvent("spiel-antwort", { detail: r }));
          })
          .catch(() => {});
      setOffen(false);
      setGewaehlt([]);
      setSchritt(0);
      setTippOffen(false);
      setEingabe("");
      setPruefung(null);
      kartenZaehler.current++;
      setZug(0);
      setPos((p) => p + 1);
    },
    [k, kursId, themaId, gewaehlt, beiAntwort],
  );

  /** MC automatisch bewerten: alles richtig angekreuzt → gewusst, ein Fehler → teilweise */
  const mcBewertung = useCallback((): Bewertung => {
    if (!k?.optionen) return "falsch";
    if (k.einzeln) return gewaehlt.length === 1 && k.optionen[gewaehlt[0]]?.richtig ? "richtig" : "falsch";
    if (k.kreuze) return stufeFuer(kreuzPunkte(k.optionen, gewaehlt), k.optionen.filter((o) => o.richtig).length);
    let fehler = 0;
    k.optionen.forEach((o, i) => {
      if (o.richtig !== gewaehlt.includes(i)) fehler++;
    });
    return fehler === 0 ? "richtig" : fehler === 1 ? "teilweise" : "falsch";
  }, [k, gewaehlt]);

  const zahlBewertung = useCallback((): Bewertung => (k?.zahl && zahlRichtig(eingabe, k.zahl.wert, k.zahl.toleranz) ? "richtig" : "falsch"), [k, eingabe]);

  /** Auswahl einer Antwort: bei „genau eine richtig“ ersetzt ein Klick das bisherige Kreuz */
  const waehle = useCallback(
    (i: number) => setGewaehlt((g) => (g.includes(i) ? g.filter((x) => x !== i) : k?.einzeln ? [i] : [...g, i])),
    [k],
  );

  const aufdecken = useCallback(() => {
    if (!offen && schritte.length && schritt < schritte.length) setSchritt((s) => s + 1);
    else setOffen(true);
  }, [offen, schritte.length, schritt]);

  /** Eigene Antwort von der KI prüfen lassen; Lösung wird gleichzeitig aufgedeckt */
  const kiPruefen = useCallback(async () => {
    if (!k || k.optionen || !eingabe.trim()) return;
    const meine = kartenZaehler.current;
    setOffen(true);
    setSchritt(schritte.length);
    setPruefung({ status: "laeuft" });
    try {
      const r = await fetch("/api/bewerten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ frage: k.h?.frage ?? k.frage, musterloesung: k.h?.antwort ?? k.antwort, schritte: k.h?.schritte ?? k.schritte, antwort: eingabe.trim(), afb: k.afb }),
      });
      const j = await r.json().catch(() => ({}));
      if (meine !== kartenZaehler.current) return; // schon weiter
      if (!r.ok || !j.bewertung) setPruefung({ status: "fehler", fehler: j.fehler ?? (navigator.onLine ? "Die KI-Prüfung hat gerade nicht geklappt. Bewerte bitte selbst." : "Offline: Bewerte bitte selbst.") });
      else setPruefung({ status: "fertig", e: j as KiErgebnis });
    } catch {
      if (meine === kartenZaehler.current) setPruefung({ status: "fehler", fehler: "Keine Verbindung zur KI. Bewerte bitte selbst." });
    }
  }, [k, eingabe, schritte.length]);
  const kiVorschlag = pruefung?.status === "fertig" ? pruefung.e.bewertung : null;

  // ---- Tastatur: Leertaste/Enter = aufdecken bzw. weiter, 1/2/3 = bewerten, bei MC vorher 1–4 bzw. A–D ankreuzen ----
  useEffect(() => {
    if (fertig) return;
    const taste = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const ziel = e.target as HTMLElement;
      if (ziel?.closest("input, textarea, select, [contenteditable]")) return;
      // Auswahl-Menüs und Schalter bedienen sich selbst mit Leertaste/Enter
      if (ziel?.closest('[role="dialog"], [aria-haspopup], [role="switch"], [role="radiogroup"]')) return;
      if (document.querySelector("[data-blatt-offen]")) return;
      const key = e.key.toLowerCase();
      if (k?.optionen && !offen) {
        const i = key.length === 1 ? Math.max("12345".indexOf(key), "abcde".indexOf(key)) : -1;
        if (i >= 0 && i < k.optionen.length) {
          e.preventDefault();
          waehle(i);
          return;
        }
      }
      if (key === " " || key === "enter") {
        e.preventDefault();
        if (k?.optionen && offen) bewerten(mcBewertung());
        else if (k?.zahl) {
          if (offen) bewerten(zahlBewertung());
          else (document.querySelector("[data-zahl-feld]") as HTMLInputElement | null)?.focus();
        }
        else if (offen && kiVorschlag) bewerten(kiVorschlag);
        else if (!offen) {
          if (k?.optionen) setOffen(true);
          else aufdecken();
        }
        return;
      }
      if (offen && !k?.optionen && !k?.zahl) {
        const b = ({ "1": "falsch", arrowleft: "falsch", "2": "teilweise", arrowdown: "teilweise", "3": "richtig", arrowright: "richtig" } as Record<string, Bewertung>)[key];
        if (b) {
          e.preventDefault();
          bewerten(b);
        }
      }
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, [fertig, k, offen, bewerten, mcBewertung, zahlBewertung, waehle, aufdecken, kiVorschlag]);

  // ---- Wischen (iPad/iPhone): nach dem Aufdecken rechts = gewusst, links = nicht gewusst ----
  const wisch = useRef<{ x: number; y: number } | null>(null);
  const darfWischen = offen && !!k && !k.optionen && !k.zahl;
  const onPointerDown = (e: React.PointerEvent) => {
    if (!darfWischen || e.pointerType === "mouse") return;
    wisch.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!wisch.current) return;
    const dx = e.clientX - wisch.current.x;
    if (Math.abs(dx) > Math.abs(e.clientY - wisch.current.y)) setZug(dx);
  };
  const onPointerUp = () => {
    if (!wisch.current) return;
    wisch.current = null;
    if (zug > 90) bewerten("richtig");
    else if (zug < -90) bewerten("falsch");
    else setZug(0);
  };

  const anzahl = { richtig: werte.filter((w) => w === "richtig").length, teilweise: werte.filter((w) => w === "teilweise").length, falsch: werte.filter((w) => w === "falsch").length };
  const n = Math.max(rundeGesamt, 1);

  return (
    <div className="flex flex-col gap-3">
      {offline > 0 && (
        <p className="rounded-xl border border-amber-400 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
          Offline: {offline} Antwort(en) sind auf diesem Gerät gespeichert und werden nachgereicht, sobald du wieder Internet hast.
        </p>
      )}
      {probe && !fertig && (
        <div className={`sticky top-3 sm:top-16 lg:top-3 z-10 self-end rounded-full px-3 py-1 shadow-sm text-sm font-semibold tabular-nums ${rest < 300 ? "bg-red-600 text-white" : "bg-zinc-100 dark:bg-zinc-800"}`}>
          ⏱ {Math.floor(rest / 60)}:{String(rest % 60).padStart(2, "0")}
        </div>
      )}
<<<<<<< HEAD
      {!probe && !extern && (
        <div className="flex flex-wrap items-center gap-2">
          {zeigeAfb && (
            <Segment
              name="AFB"
              wert={String(filter)}
              optionen={[{ wert: "0", text: "Alle", anzahl: karten.length }, ...afbStufen.map((a) => ({ wert: String(a), text: AFB[a], anzahl: karten.filter((x) => x.afb === a).length }))]}
              onChange={(w) => (setFilter(Number(w)), neueRunde(nurIdx))}
            />
          )}
          {zeigeMc && <Schalter an={nurMc} onChange={(an) => (setNurMc(an), neueRunde(nurIdx))} text={`Nur Multiple Choice (${mcAnzahl})`} />}
          <span className="ml-auto flex items-center gap-2">
            <Schalter an={mischen} onChange={(an) => (setMischen(an), neueRunde(nurIdx))} text="Mischen" />
            <FokusKnopf />
          </span>
        </div>
      )}
=======
      <div className={`flex flex-wrap gap-2 ${probe || extern ? "hidden" : ""}`}>
        {[0, 1, 2, 3].map((f) => (
          <button key={f} className={chip(filter === f)} onClick={() => (setFilter(f), neueRunde(nurIdx))}>
            {f ? AFB[f] : "Alle"} ({f ? karten.filter((x) => x.afb === f).length : karten.length})
          </button>
        ))}
        <button className={chip(mischen)} onClick={() => (setMischen(!mischen), neueRunde(nurIdx))}>
          Mischen
        </button>
        <FokusKnopf />
        {mcAnzahl > 0 && mcAnzahl < karten.length && (
          <button className={chip(nurMc)} onClick={() => (setNurMc(!nurMc), neueRunde(nurIdx))}>
            Nur Multiple Choice ({mcAnzahl})
          </button>
        )}
      </div>
>>>>>>> origin/main

      {/* Fortschritt: farbige Abschnitte für gewusst / teilweise / nicht gewusst */}
      {!fertig && liste.length > 0 && (
        <div className="flex items-center gap-3">
          <div className="relative flex h-2 flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800" aria-hidden>
            <span className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${(anzahl.richtig / n) * 100}%` }} />
            <span className="h-full bg-amber-400 transition-all duration-300" style={{ width: `${(anzahl.teilweise / n) * 100}%` }} />
            <span className="h-full bg-red-500 transition-all duration-300" style={{ width: `${(anzahl.falsch / n) * 100}%` }} />
          </div>
          <span className="shrink-0 text-sm font-medium tabular-nums text-zinc-500">
            {Math.min(pos + 1, rundeGesamt).toLocaleString("de-DE")} / {rundeGesamt.toLocaleString("de-DE")}
          </span>
          {extern && werte.length > 0 && (
            <button className="shrink-0 rounded-lg px-2 py-1 text-sm font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200" onClick={() => setBeendet(true)}>
              Runde beenden
            </button>
          )}
        </div>
      )}

      {fertig ? (
        <Auswertung
          probe={probe}
          prozent={prozent}
          punkte={punkte}
          gesamt={gesamtMax}
          fragen={liste.length}
          beantwortet={werte.length}
          bestehen={bestehen}
          anzahl={anzahl}
          proThema={proThema}
          falsche={falsche}
          ende={ende}
          nochmal={() => neueRunde(null)}
          nurFalsche={() => neueRunde(falsche.map((x) => x.idx))}
        />
      ) : laedt ? (
        <div className="karte flex items-center gap-2 text-sm text-zinc-500" aria-live="polite">
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-accent-400 border-t-transparent" /> Weitere Fragen werden geladen …
        </div>
      ) : liste.length === 0 ? (
        <p className="karte text-sm text-zinc-500">Keine Fragen für diesen Filter.</p>
      ) : (
        <div
          key={`${pos}-${seed}`}
          className={`karte karte-rein relative flex touch-pan-y select-text flex-col gap-4 !p-5 sm:!p-7`}
          style={zug ? { transform: `translateX(${zug}px) rotate(${zug / 40}deg)`, transition: "none" } : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {zug !== 0 && (
            <span
              className={`pointer-events-none absolute top-4 rounded-lg px-2 py-1 text-sm font-bold ${zug > 0 ? "right-4 bg-emerald-500 text-white" : "left-4 bg-red-500 text-white"}`}
              style={{ opacity: Math.min(Math.abs(zug) / 90, 1) }}
            >
              {zug > 0 ? "✓ Gewusst" : "✗ Nicht gewusst"}
            </span>
          )}
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
            <span className="flex min-w-0 items-center gap-1.5">
              {k.quelle && <span className="chip !bg-amber-100 !text-amber-800 dark:!bg-amber-500/15 dark:!text-amber-300">{k.quelle}</span>}
              {k.thema && <span className="truncate">{k.thema}</span>}
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              <PartnerPunkt themaId={k.themaId ?? themaId} art={k.art ?? "katalog"} nr={k.nr} />
              {AFB[k.afb] && <span className="chip">{AFB[k.afb]}</span>}
              {k.punkte && !k.kreuze ? <span className="chip">{k.punkte} {k.punkte === 1 ? "Punkt" : "Punkte"}</span> : null}
            </span>
          </div>
          <div className="text-lg font-semibold leading-snug sm:text-xl [&_.katex]:text-[1.05em]" dangerouslySetInnerHTML={{ __html: k.h?.frage ?? esc(k.frage) }} />
          {k.optionen && (
            <div className="flex flex-col gap-2">
              {!offen && (
                <p className="text-xs text-zinc-500">
                  {k.einzeln
                    ? "Genau eine Antwort ist richtig."
                    : k.kreuze
                      ? `${k.punkte} richtige ${k.punkte === 1 ? "Antwort" : "Antworten"}, ${k.punkte} ${k.punkte === 1 ? "Punkt" : "Punkte"}. Mehr Kreuze als richtige Antworten = 0 Punkte.`
                      : "Alle richtigen Aussagen ankreuzen (eine oder mehrere)."}
                </p>
              )}
              {k.optionen.map((o, i) => {
                const an = gewaehlt.includes(i);
                const farbe = !offen
                  ? an
                    ? "border-accent-500 bg-accent-50 dark:bg-accent-500/10"
                    : "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800/60"
                  : o.richtig
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10"
                    : an
                      ? "border-red-500 bg-red-50 dark:bg-red-500/10"
                      : "border-zinc-200 opacity-60 dark:border-zinc-700";
                return (
                  <button
                    key={i}
                    disabled={offen}
                    onClick={() => waehle(i)}
                    className={`flex gap-3 rounded-xl border-2 p-3 text-left transition-colors ${farbe}`}
                  >
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center ${k.einzeln ? "rounded-full" : "rounded-md"} border-2 text-[10px] font-bold ${
                        an ? (offen && !o.richtig ? "border-red-500 bg-red-500 text-white" : "border-accent-500 bg-accent-500 text-white") : "border-zinc-300 text-zinc-400 dark:border-zinc-600"
                      }`}
                      aria-hidden
                    >
                      {an ? "✓" : <span className="hidden lg:inline">{i + 1}</span>}
                    </span>
                    <span className="min-w-0">
                      <span className="font-medium" dangerouslySetInnerHTML={{ __html: o.html ?? esc(o.text) }} />
                      {offen && (o.erklaerungHtml || o.erklaerung) && (
                        <span className="mt-1 block text-sm text-zinc-600 dark:text-zinc-400" dangerouslySetInnerHTML={{ __html: o.erklaerungHtml ?? esc(o.erklaerung!) }} />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Tipp und Rechenweg Schritt für Schritt */}
          {/* Rechenaufgabe: nur das Ergebnis eintragen */}
          {k.zahl && (
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (offen) bewerten(zahlBewertung());
                else if (eingabe.trim()) setOffen(true);
              }}
            >
              <label className="text-xs text-zinc-500" htmlFor="zahl-feld">
                Lösungsfeld: nur das Ergebnis eintragen (Komma oder Punkt, ohne Einheit). Gerundet wird auf 2 Nachkommastellen.
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="zahl-feld"
                  data-zahl-feld
                  autoFocus
                  inputMode="decimal"
                  autoComplete="off"
                  readOnly={offen}
                  value={eingabe}
                  onChange={(e) => setEingabe(e.target.value)}
                  onKeyDown={(e) => e.key === "Escape" && (e.target as HTMLInputElement).blur()}
                  placeholder="Ergebnis"
                  className={`w-44 rounded-xl border-2 bg-white px-3 py-2 text-lg font-semibold tabular-nums outline-none transition dark:bg-zinc-900 ${
                    !offen
                      ? "border-zinc-200 focus:border-accent-400 focus:ring-2 focus:ring-accent-200 dark:border-zinc-700 dark:focus:ring-accent-500/30"
                      : zahlBewertung() === "richtig"
                        ? "border-emerald-500"
                        : "border-red-500"
                  }`}
                />
                {!offen && (
                  <button type="submit" className="knopf !py-2.5" disabled={!eingabe.trim()}>
                    Prüfen <Taste>Enter</Taste>
                  </button>
                )}
              </div>
            </form>
          )}

          {!k.optionen && !k.zahl && !offen && (tippOffen || schritt > 0) && (
            <div className="flex flex-col gap-2">
              {tippOffen && k.h?.tipp && (
                <p className="kasten kasten-tipp !m-0" dangerouslySetInnerHTML={{ __html: `💡 ${k.h.tipp}` }} />
              )}
              {schritte.slice(0, schritt).map((s, i) => (
                <div key={i} className="karte-rein flex gap-3 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/60">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent-100 text-xs font-bold text-accent-700 dark:bg-accent-500/20 dark:text-accent-300">{i + 1}</span>
                  <div className="min-w-0 leading-relaxed" dangerouslySetInnerHTML={{ __html: s }} />
                </div>
              ))}
            </div>
          )}

          {offen && k.zahl ? (
            <div className="flex flex-col items-start gap-2">
              <p className={`text-sm font-semibold ${zahlBewertung() === "richtig" ? "text-emerald-600" : "text-red-600"}`}>
                {zahlBewertung() === "richtig" ? "✓ Richtig!" : `✗ Leider falsch. Richtig ist ${zahlText(k.zahl.wert)}.`}
              </p>
              <div className="w-full rounded-xl bg-zinc-50 p-4 text-sm leading-relaxed dark:bg-zinc-800/60" dangerouslySetInnerHTML={{ __html: k.h?.antwort ?? esc(k.antwort) }} />
              <button className="knopf w-full sm:w-auto" onClick={() => bewerten(zahlBewertung())}>
                Weiter → <Taste>Leertaste</Taste>
              </button>
            </div>
          ) : k.zahl ? null : offen && k.optionen ? (
            <div className="flex flex-col items-start gap-2">
              <p className={`text-sm font-semibold ${{ richtig: "text-emerald-600", teilweise: "text-amber-600", falsch: "text-red-600" }[mcBewertung()]}`}>
                {k.kreuze
                  ? gewaehlt.length > (k.punkte ?? 0)
                    ? "✗ Zu viele Kreuze: 0 Punkte"
                    : `${{ richtig: "✓", teilweise: "~", falsch: "✗" }[mcBewertung()]} ${kreuzPunkte(k.optionen, gewaehlt)} von ${k.punkte} Punkten`
                  : { richtig: "✓ Alles richtig!", teilweise: "~ Fast, eine Aussage falsch eingeschätzt", falsch: "✗ Noch nicht" }[mcBewertung()]}
              </p>
              <div className="w-full rounded-xl bg-zinc-50 p-4 text-sm leading-relaxed dark:bg-zinc-800/60" dangerouslySetInnerHTML={{ __html: k.h?.antwort ?? esc(k.antwort) }} />
              {k.h?.grafik && <div className="antwort-rein w-full" dangerouslySetInnerHTML={{ __html: k.h.grafik }} />}
              <button className="knopf w-full sm:w-auto" onClick={() => bewerten(mcBewertung())}>
                Weiter → <Taste>Leertaste</Taste>
              </button>
            </div>
          ) : offen ? (
            <>
              {schritte.length > 0 && (
                <div className="flex flex-col gap-2">
                  {schritte.map((s, i) => (
                    <div key={i} className="flex gap-3 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/60">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent-100 text-xs font-bold text-accent-700 dark:bg-accent-500/20 dark:text-accent-300">{i + 1}</span>
                      <div className="min-w-0 leading-relaxed" dangerouslySetInnerHTML={{ __html: s }} />
                    </div>
                  ))}
                </div>
              )}
              {pruefung && <KiFeedback eingabe={eingabe} pruefung={pruefung} />}
              {k.antwort.trim() && <div className="antwort-rein rounded-xl border-l-4 border-accent-400 bg-zinc-50 p-4 leading-relaxed dark:bg-zinc-800/60" dangerouslySetInnerHTML={{ __html: k.h?.antwort ?? esc(k.antwort) }} />}
              {k.h?.grafik && <div className="antwort-rein" dangerouslySetInnerHTML={{ __html: k.h.grafik }} />}
              {kiVorschlag && (
                <button className="knopf w-full !py-3" onClick={() => bewerten(kiVorschlag)}>
                  Weiter mit KI-Bewertung: {BEWERTUNG_TEXT[kiVorschlag]} <Taste>Leertaste</Taste>
                </button>
              )}
              {kiVorschlag && <p className="-mt-1 text-center text-xs text-zinc-400">Nicht einverstanden? Dann wähl unten selbst.</p>}
              <div className="ki-wahl grid grid-cols-3 gap-2">
                <button className="rounded-xl bg-red-50 px-2 py-3 text-sm font-semibold text-red-700 ring-1 ring-red-200 transition hover:bg-red-100 active:scale-[0.97] dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30" onClick={() => bewerten("falsch")} data-ki={kiVorschlag === "falsch" || undefined}>
                  ✗ Nicht gewusst <Taste>1</Taste>
                </button>
                <button className="rounded-xl bg-amber-50 px-2 py-3 text-sm font-semibold text-amber-700 ring-1 ring-amber-200 transition hover:bg-amber-100 active:scale-[0.97] dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30" onClick={() => bewerten("teilweise")} data-ki={kiVorschlag === "teilweise" || undefined}>
                  ~ Teilweise <Taste>2</Taste>
                </button>
                <button className="rounded-xl bg-emerald-50 px-2 py-3 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100 active:scale-[0.97] dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30" onClick={() => bewerten("richtig")} data-ki={kiVorschlag === "richtig" || undefined}>
                  ✓ Gewusst <Taste>3</Taste>
                </button>
              </div>
              <p className="text-center text-xs text-zinc-400 lg:hidden">Tipp: nach rechts wischen = gewusst, nach links = nicht gewusst</p>
            </>
          ) : (
            <>
            {!k.optionen && kiDa && (
              <div className="flex flex-col gap-1">
                <textarea
                  value={eingabe}
                  onChange={(e) => setEingabe(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      kiPruefen();
                    } else if (e.key === "Escape") (e.target as HTMLTextAreaElement).blur();
                  }}
                  rows={eingabe ? Math.min(10, Math.max(3, eingabe.split("\n").length + 1)) : 2}
                  maxLength={4000}
                  placeholder="Deine Antwort (freiwillig), die KI prüft sie dann und gibt dir Feedback"
                  className="w-full resize-y rounded-xl border border-zinc-200 bg-white p-3 text-sm leading-relaxed outline-none transition placeholder:text-zinc-400 focus:border-accent-400 focus:ring-2 focus:ring-accent-200 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:ring-accent-500/30"
                />
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {!k.optionen && k.h?.tipp && !tippOffen && (
                <button className="knopf-2 !py-2.5 sm:!py-2" onClick={() => setTippOffen(true)}>
                  💡 Tipp
                </button>
              )}
              {!k.optionen && schritte.length > 0 && schritt < schritte.length && (
                <button className="knopf-2 !py-2.5 sm:!py-2" onClick={() => setSchritt((s) => s + 1)}>
                  {schritt === 0 ? "Ersten Schritt zeigen" : "Nächster Schritt"} ({schritt}/{schritte.length})
                </button>
              )}
              {!k.optionen && kiDa && eingabe.trim() ? (
                <>
                  <button className="knopf flex-1 !py-3 sm:flex-none sm:!py-2" onClick={kiPruefen}>
                    ✨ Antwort prüfen lassen <Taste>Strg+Enter</Taste>
                  </button>
                  <button className="knopf-2 !py-2.5 sm:!py-2" onClick={() => setOffen(true)}>
                    Nur Lösung zeigen
                  </button>
                </>
              ) : (
                <button className="knopf flex-1 !py-3 sm:flex-none sm:!py-2" onClick={() => setOffen(true)}>
                  {k.optionen ? "Prüfen" : schritte.length ? "Ganze Lösung" : "Antwort zeigen"} <Taste>Leertaste</Taste>
                </button>
              )}
            </div>
            </>
          )}

          <div className="-mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-zinc-100 pt-3 text-sm dark:border-zinc-800">
            {(k.stelleThemaId ?? k.themaId ?? themaId) && (
              <StelleKnopf themaId={(k.stelleThemaId ?? k.themaId ?? themaId)!} frage={k.frage} antwort={k.antwort} abschnitt={k.abschnitt} />
            )}
            {kiDa && (
              <ErklaerKnopf frage={k.frage} antwort={k.antwort} optionen={k.optionen?.map((o) => `${o.text}${offen ? (o.richtig ? " (richtig)" : " (falsch)") : ""}`)} themaId={k.stelleThemaId ?? k.themaId ?? themaId} abschnitt={k.abschnitt} />
            )}
            {(k.themaId ?? themaId) && <MeldenKnopf themaId={(k.themaId ?? themaId)!} art={k.art ?? "katalog"} nr={k.nr} />}
          </div>
        </div>
      )}
      {!fertig && liste.length > 0 && (
        <p className="hidden text-center text-xs text-zinc-400 lg:block">
          Tastatur: <Taste>Leertaste</Taste> aufdecken · <Taste>1</Taste> <Taste>2</Taste> <Taste>3</Taste> bewerten{mcAnzahl ? <> · bei MC <Taste>1</Taste>–<Taste>4</Taste> ankreuzen</> : null}
        </p>
      )}
    </div>
  );
}

function KiFeedback({ eingabe, pruefung }: { eingabe: string; pruefung: Pruefung }) {
  const farbe =
    pruefung.status === "fertig"
      ? { richtig: "border-emerald-400 bg-emerald-50 dark:bg-emerald-500/10", teilweise: "border-amber-400 bg-amber-50 dark:bg-amber-500/10", falsch: "border-red-400 bg-red-50 dark:bg-red-500/10" }[pruefung.e.bewertung]
      : "border-zinc-300 bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-800/60";
  return (
    <div className="antwort-rein flex flex-col gap-2">
      <div className="rounded-xl bg-zinc-50 p-3 text-sm dark:bg-zinc-800/60">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-400">Deine Antwort</p>
        <p className="whitespace-pre-wrap leading-relaxed">{eingabe}</p>
      </div>
      <div className={`rounded-xl border-l-4 p-3 text-sm leading-relaxed ${farbe}`} aria-live="polite">
        {pruefung.status === "laeuft" ? (
          <p className="flex items-center gap-2 text-zinc-500">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-accent-400 border-t-transparent" /> KI prüft deine Antwort …
          </p>
        ) : pruefung.status === "fehler" ? (
          <p className="text-zinc-600 dark:text-zinc-300">⚠️ {pruefung.fehler}</p>
        ) : (
          <>
            <p className={`font-semibold ${{ richtig: "text-emerald-700 dark:text-emerald-300", teilweise: "text-amber-700 dark:text-amber-300", falsch: "text-red-700 dark:text-red-300" }[pruefung.e.bewertung]}`}>
              KI: {BEWERTUNG_TEXT[pruefung.e.bewertung]}
            </p>
            {pruefung.e.feedback && <p className="mt-1 whitespace-pre-wrap">{pruefung.e.feedback}</p>}
            {pruefung.e.fehlt && (
              <p className="mt-2 whitespace-pre-wrap text-zinc-600 dark:text-zinc-300">
                <span className="font-semibold">Gefehlt hat: </span>
                {pruefung.e.fehlt}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Taste({ children }: { children: ReactNode }) {
  return <kbd className="ml-1 hidden rounded border border-current/25 px-1 py-px font-sans text-[10px] font-medium opacity-60 lg:inline">{children}</kbd>;
}

function Auswertung(p: {
  probe: boolean;
  prozent: number;
  punkte: number;
  gesamt: number;
  fragen: number;
  beantwortet: number;
  bestehen?: number;
  anzahl: { richtig: number; teilweise: number; falsch: number };
  proThema: Map<string, { p: number; n: number }>;
  falsche: Karte[];
  ende?: ReactNode;
  nochmal: () => void;
  nurFalsche: () => void;
}) {
  const quote = p.beantwortet ? Math.round(((p.anzahl.richtig + p.anzahl.teilweise / 2) / p.beantwortet) * 100) : 0;
  const wert = p.probe ? p.prozent : quote;
  const farbe = wert >= 75 ? "#10b981" : wert >= 50 ? "#f59e0b" : "#ef4444";
  const spruch = wert >= 90 ? "Stark! Das sitzt. 🎉" : wert >= 70 ? "Gut gemacht! 💪" : wert >= 50 ? "Solide, da geht noch was." : "Dranbleiben, Wiederholung macht's. 🔁";
  return (
    <div className="karte karte-rein flex flex-col gap-5 !p-5 sm:!p-7">
      <div className="flex items-center gap-5">
        <Ring wert={wert} farbe={farbe} />
        <div className="min-w-0">
          <p className="text-xl font-semibold">
            {p.probe ? (p.bestehen !== undefined ? (p.prozent >= p.bestehen ? "✅ Bestanden" : "❌ Noch nicht bestanden") : "Probeklausur fertig") : spruch}
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            {p.probe
              ? `${p.punkte} von ${p.gesamt} Punkten${p.gesamt === p.fragen ? " (teilweise = halber Punkt)" : ""}${p.bestehen !== undefined ? `, bestanden ab ${p.bestehen} %` : ""}.${p.beantwortet < p.fragen ? ` ${p.fragen - p.beantwortet} Fragen nicht mehr geschafft.` : ""}`
              : `${p.beantwortet} Fragen beantwortet`}
          </p>
          <p className="mt-2 flex flex-wrap gap-2 text-sm">
            <span className="chip !bg-emerald-100 !text-emerald-800 dark:!bg-emerald-500/15 dark:!text-emerald-300">✓ {p.anzahl.richtig}</span>
            <span className="chip !bg-amber-100 !text-amber-800 dark:!bg-amber-500/15 dark:!text-amber-300">~ {p.anzahl.teilweise}</span>
            <span className="chip !bg-red-100 !text-red-800 dark:!bg-red-500/15 dark:!text-red-300">✗ {p.anzahl.falsch}</span>
          </p>
        </div>
      </div>
      {p.proThema.size > 1 && (
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">Nach Thema (schwächste zuerst)</p>
          <ul className="w-full text-sm">
            {[...p.proThema]
              .sort((a, b) => a[1].p / a[1].n - b[1].p / b[1].n)
              .map(([t, x]) => (
                <li key={t} className="flex items-center justify-between gap-3 border-b border-zinc-100 py-1.5 last:border-0 dark:border-zinc-800">
                  <span className="truncate">{t}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="balken h-1.5 w-16">
                      <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(x.p / x.n) * 100}%`, background: x.p / x.n < 0.5 ? "#ef4444" : x.p / x.n < 0.75 ? "#f59e0b" : "#10b981" }} />
                    </span>
                    <span className="w-10 text-right tabular-nums text-zinc-500">{Math.round((x.p / x.n) * 100)} %</span>
                  </span>
                </li>
              ))}
          </ul>
        </div>
      )}
      {p.falsche.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-zinc-600 dark:text-zinc-300">Nicht (ganz) gewusst: {p.falsche.length} Fragen</summary>
          <ul className="mt-2 flex flex-col gap-1.5">
            {p.falsche.map((x) => (
              <li key={x.nr + (x.themaId ?? "")} className="rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-800/60" dangerouslySetInnerHTML={{ __html: x.h?.frage ?? esc(x.frage) }} />
            ))}
          </ul>
        </details>
      )}
      <div className="flex flex-wrap gap-2">
        {p.falsche.length > 0 && !p.probe && (
          <button className="knopf" onClick={p.nurFalsche}>
            Nur die {p.falsche.length} falschen nochmal
          </button>
        )}
        {p.ende ?? (
          <button className={p.falsche.length ? "knopf-2" : "knopf"} onClick={p.nochmal}>
            Alles nochmal
          </button>
        )}
      </div>
    </div>
  );
}

const esc = (s: string) => (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");

/** Kleiner Zufallsgenerator mit Startwert (mulberry32), damit die Reihenfolge innerhalb einer Runde stabil bleibt. */
function zufallsZahlen(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates: echte, gleichverteilte Mischung (Kopie). */
export function mische<T>(liste: T[], zufall: () => number = Math.random): T[] {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}
