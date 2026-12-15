"use client";
import { Segment } from "@/components/Auswahl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Karte } from "@/components/Abfrage";
import type { KiErgebnis } from "@/lib/bewerten";
import { kreuzPunkte, maxPunkte, mcBewertung, punkteFuer, simErgebnis, stufeFuer, type SimBewertung } from "@/lib/simulation";
import { noteText, notenFarbe } from "@/lib/noten";
import { rundeStarten, rundenErgebnisse, simulationSpeichern } from "@/app/lernen/simulation/actions";
import { browserClient } from "@/lib/supabase/browser";
import { zahlRichtig, zahlText } from "@/lib/gvwlProbeklausuren";

type Phase = "start" | "warten" | "schreiben" | "korrektur" | "ergebnis";
type Person = { id: string; name: string };
type Ergebnis = Awaited<ReturnType<typeof simulationSpeichern>>;

const B_TEXT: Record<SimBewertung, string> = { richtig: "✓ Richtig", teilweise: "~ Teilweise", falsch: "✗ Falsch" };

export function Simulation(p: {
  karten: Karte[];
  minuten: number;
  kursId: string;
  fach: string;
  /** gemeinsame Simulation */
  runde?: { id: string; startAt: string | null; personen: Person[]; ichId: string };
}) {
  const { karten, minuten, runde } = p;
  const [phase, setPhase] = useState<Phase>(runde ? "warten" : "start");
  const [startAt, setStartAt] = useState<number | null>(runde?.startAt ? Date.parse(runde.startAt) : null);
  const [jetzt, setJetzt] = useState(() => Date.now());
  const [pos, setPos] = useState(0);
  const [gewaehlt, setGewaehlt] = useState<Record<number, number[]>>({});
  const [texte, setTexte] = useState<Record<number, string>>({});
  const [markiert, setMarkiert] = useState<number[]>([]);
  const [verlassen, setVerlassen] = useState(0);
  const [abgabeFrage, setAbgabeFrage] = useState(false);
  const [abgegebenAm, setAbgegebenAm] = useState<number | null>(null);
  const [bewertung, setBewertung] = useState<Record<number, SimBewertung>>({});
  const [ki, setKi] = useState<Record<number, KiErgebnis | "laeuft" | "fehler">>({});
  const [kiDa, setKiDa] = useState(false);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const [speichern, setSpeichern] = useState(false);

  const ende = startAt ? startAt + minuten * 60_000 : null;
  const rest = ende ? Math.max(0, Math.round((ende - jetzt) / 1000)) : minuten * 60;
  const offeneIdx = useMemo(() => karten.map((k, i) => (k.optionen || k.zahl ? -1 : i)).filter((i) => i >= 0), [karten]);

  useEffect(() => {
    fetch("/api/bewerten")
      .then((r) => r.json())
      .then((j) => setKiDa(Boolean(j.ki)))
      .catch(() => {});
  }, []);

  // Uhr
  useEffect(() => {
    if (phase !== "warten" && phase !== "schreiben") return;
    const id = setInterval(() => setJetzt(Date.now()), 500);
    return () => clearInterval(id);
  }, [phase]);

  // gemeinsame Runde: Startschuss live mitbekommen
  useEffect(() => {
    if (!runde || startAt) return;
    const sb = browserClient();
    const kanal = sb
      .channel(`sim-${runde.id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "sim_runden", filter: `id=eq.${runde.id}` }, (x) => {
        const s = (x.new as { start_at?: string | null }).start_at;
        if (s) setStartAt(Date.parse(s));
      })
      .subscribe();
    // Reserve, falls Live-Updates hängen
    const id = setInterval(async () => {
      const { data } = await sb.from("sim_runden").select("start_at").eq("id", runde.id).maybeSingle();
      if (data?.start_at) setStartAt(Date.parse(data.start_at));
    }, 4000);
    return () => (clearInterval(id), void sb.removeChannel(kanal));
  }, [runde, startAt]);

  // Wartezimmer → Schreiben, sobald die Startzeit erreicht ist (Nachzügler steigen mit der Restzeit ein)
  useEffect(() => {
    if (phase === "warten" && startAt && jetzt >= startAt) setPhase(ende && jetzt >= ende ? "korrektur" : "schreiben");
  }, [phase, startAt, jetzt, ende]);

  const abgeben = useCallback(() => {
    setAbgegebenAm(Date.now());
    setAbgabeFrage(false);
    // MC sofort, leere offene Antworten = falsch
    const b: Record<number, SimBewertung> = {};
    karten.forEach((k, i) => {
      if (k.optionen && k.kreuze) b[i] = stufeFuer(kreuzPunkte(k.optionen, gewaehlt[i] ?? []), maxPunkte(k));
      else if (k.optionen) b[i] = mcBewertung(k.optionen, gewaehlt[i] ?? []);
      else if (k.zahl) b[i] = zahlRichtig(texte[i] ?? "", k.zahl.wert, k.zahl.toleranz) ? "richtig" : "falsch";
      else if (!(texte[i] ?? "").trim()) b[i] = "falsch";
    });
    setBewertung(b);
    setPhase("korrektur");
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }, [karten, gewaehlt, texte]);

  // Zeit um → automatisch abgeben
  useEffect(() => {
    if (phase === "schreiben" && rest === 0) abgeben();
  }, [phase, rest, abgeben]);

  // Klausurbedingungen: App verlassen wird gezählt
  useEffect(() => {
    if (phase !== "schreiben") return;
    const weg = () => document.visibilityState === "hidden" && setVerlassen((v) => v + 1);
    document.addEventListener("visibilitychange", weg);
    const warnen = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warnen);
    return () => (document.removeEventListener("visibilitychange", weg), window.removeEventListener("beforeunload", warnen));
  }, [phase]);

  function starten() {
    document.documentElement.requestFullscreen?.().catch(() => {});
    const s = Date.now();
    setStartAt(s);
    setJetzt(s);
    setPhase("schreiben");
  }

  async function kiPruefen(i: number) {
    const k = karten[i];
    setKi((x) => ({ ...x, [i]: "laeuft" }));
    try {
      const r = await fetch("/api/bewerten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ frage: k.frage, musterloesung: k.antwort, schritte: k.schritte, antwort: texte[i], afb: k.afb }),
      });
      const j = (await r.json()) as KiErgebnis & { fehler?: string };
      if (!r.ok || !j.bewertung) throw new Error(j.fehler);
      setKi((x) => ({ ...x, [i]: j }));
      setBewertung((b) => (b[i] ? b : { ...b, [i]: j.bewertung }));
    } catch {
      setKi((x) => ({ ...x, [i]: "fehler" }));
    }
  }

  async function alleKi() {
    const offen = offeneIdx.filter((i) => !bewertung[i] && (texte[i] ?? "").trim());
    // zwei gleichzeitig, damit es schnell geht, aber das Gratis-Kontingent nicht überrennt
    let n = 0;
    const arbeiter = async () => {
      while (n < offen.length) await kiPruefen(offen[n++]);
    };
    await Promise.all([arbeiter(), arbeiter()]);
  }

  const details = karten.map((k, i) => ({ t: k.themaId ?? "", n: k.nr ?? i, art: k.art ?? ("katalog" as const), afb: k.afb, b: bewertung[i], max: maxPunkte(k), p: k.kreuze && k.optionen ? kreuzPunkte(k.optionen, gewaehlt[i] ?? []) : undefined, a: k.optionen ? (gewaehlt[i] ?? []) : texte[i], kf: kiText(ki[i]) }));
  const fehlend = details.filter((d) => !d.b).length;

  async function auswerten() {
    setSpeichern(true);
    const dauerSek = startAt ? Math.round(((abgegebenAm ?? Date.now()) - startAt) / 1000) : 0;
    const r = await simulationSpeichern({
      kursId: p.kursId,
      rundeId: runde?.id ?? null,
      minuten,
      dauerSek,
      fach: p.fach,
      details: details.map((d) => ({ ...d, b: d.b ?? "falsch" })),
    }).catch(() => ({ ok: false as const }));
    setErgebnis(r);
    setSpeichern(false);
    setPhase("ergebnis");
    window.scrollTo({ top: 0 });
  }

  // ------------------------------------------------------------------ Ansichten

  if (phase === "start" || phase === "warten") {
    const countdown = startAt ? Math.max(0, Math.ceil((startAt - jetzt) / 1000)) : null;
    return (
      <div className="karte flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            [String(karten.length), "Fragen"],
            [String(minuten), "Minuten"],
            [String(details.reduce((a, d) => a + d.max, 0)), "Punkte"],
          ].map(([z, t]) => (
            <div key={t} className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/60">
              <div className="text-2xl font-semibold tabular-nums">{z}</div>
              <div className="text-xs text-zinc-500">{t}</div>
            </div>
          ))}
        </div>
        <div className="text-sm leading-relaxed">
          <p className="font-semibold">Klausurbedingungen</p>
          <ul className="mt-1 list-disc pl-5 text-zinc-600 dark:text-zinc-300">
            <li>Die Zeit läuft wie in der echten Klausur. Bei 0:00 wird automatisch abgegeben.</li>
            <li>Keine Tipps, kein „Wo steht das?“, keine Lösungen bis zur Abgabe.</li>
            <li>Du kannst zwischen den Fragen springen und Fragen markieren.</li>
            <li>Verlässt du die App (anderer Tab, andere App), wird das gezählt.</li>
            <li>Danach: Multiple Choice und Rechenaufgaben werden automatisch korrigiert, offene Antworten korrigiert die KI oder du selbst. Am Ende gibt es eine Note.</li>
          </ul>
        </div>
        {runde ? (
          <div className="flex flex-col gap-3 rounded-2xl bg-accent-50 p-4 dark:bg-accent-500/10">
            <p className="text-sm">
              <b>Gemeinsame Simulation</b> mit {runde.personen.filter((x) => x.id !== runde.ichId).map((x) => x.name).join(", ") || "deiner Gruppe"}: gleiche Fragen, gleiche Zeit, danach der Vergleich.
            </p>
            {countdown !== null ? (
              <p className="text-center text-4xl font-bold tabular-nums">{countdown > 0 ? `Start in ${countdown} …` : "Los!"}</p>
            ) : (
              <>
                <button className="knopf !py-3" onClick={() => rundeStarten(runde.id)}>
                  🚦 Alle sind da: Starten (in 10 Sekunden)
                </button>
                <p className="text-xs text-zinc-500">Schick den Link dieser Seite an die anderen oder warte, bis sie die Einladung annehmen. Wer startet, startet für alle.</p>
                <Kopieren />
              </>
            )}
          </div>
        ) : (
          <button className="knopf !py-3 text-base" onClick={starten}>
            ✍️ Simulation starten
          </button>
        )}
      </div>
    );
  }

  if (phase === "schreiben") {
    const k = karten[pos];
    const opts = k.optionen;
    const beantwortet = karten.filter((x, i) => (x.optionen ? (gewaehlt[i] ?? []).length : (texte[i] ?? "").trim())).length;
    return (
      <div className="flex flex-col gap-3">
        <div className="sticky top-3 z-20 flex items-center justify-between gap-2 rounded-2xl bg-white/90 px-3 py-2 shadow-sm ring-1 ring-zinc-200 backdrop-blur sm:top-16 lg:top-3 dark:bg-zinc-900/90 dark:ring-zinc-800">
          <span className="text-sm text-zinc-500 tabular-nums">
            {beantwortet}/{karten.length} beantwortet
          </span>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold tabular-nums ${rest < 300 ? "bg-red-600 text-white" : "bg-zinc-100 dark:bg-zinc-800"}`}>
            ⏱ {Math.floor(rest / 3600) ? `${Math.floor(rest / 3600)}:` : ""}
            {String(Math.floor((rest % 3600) / 60)).padStart(Math.floor(rest / 3600) ? 2 : 1, "0")}:{String(rest % 60).padStart(2, "0")}
          </span>
          <button className="knopf !py-1.5" onClick={() => setAbgabeFrage(true)}>
            Abgeben
          </button>
        </div>

        {abgabeFrage && (
          <div className="karte flex flex-col gap-2 border-amber-300 dark:border-amber-600/50">
            <p className="font-semibold">Wirklich abgeben?</p>
            <p className="text-sm text-zinc-500">
              {karten.length - beantwortet ? `${karten.length - beantwortet} Fragen sind noch leer. ` : ""}
              {markiert.length ? `${markiert.length} markiert. ` : ""}Danach kannst du nichts mehr ändern.
            </p>
            <div className="flex gap-2">
              <button className="knopf" onClick={abgeben}>
                Ja, abgeben
              </button>
              <button className="knopf-2" onClick={() => setAbgabeFrage(false)}>
                Weiterschreiben
              </button>
            </div>
          </div>
        )}

        {/* Fragen-Übersicht */}
        <div className="flex flex-wrap gap-1.5">
          {karten.map((x, i) => {
            const fertig = x.optionen ? (gewaehlt[i] ?? []).length > 0 : !!(texte[i] ?? "").trim();
            return (
              <button
                key={i}
                onClick={() => setPos(i)}
                className={`relative h-8 w-8 rounded-lg text-xs font-semibold tabular-nums ring-1 transition ${
                  i === pos ? "bg-accent-600 text-white ring-accent-600" : fertig ? "bg-zinc-200 ring-zinc-300 dark:bg-zinc-700 dark:ring-zinc-600" : "bg-white ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-700"
                }`}
                aria-label={`Frage ${i + 1}`}
              >
                {i + 1}
                {markiert.includes(i) && <span className="absolute -top-1 -right-1 text-[10px]">🚩</span>}
              </button>
            );
          })}
        </div>

        <div key={pos} className="karte karte-rein flex flex-col gap-4 !p-5 sm:!p-7">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>
              Frage {pos + 1} · {maxPunkte(k)} {maxPunkte(k) === 1 ? "Punkt" : "Punkte"}
            </span>
            <button className={`chip !py-1 ${markiert.includes(pos) ? "!bg-amber-100 !text-amber-800 dark:!bg-amber-500/20 dark:!text-amber-300" : ""}`} onClick={() => setMarkiert((m) => (m.includes(pos) ? m.filter((x) => x !== pos) : [...m, pos]))}>
              🚩 {markiert.includes(pos) ? "Markiert" : "Markieren"}
            </button>
          </div>
          <div className="text-lg font-semibold leading-snug sm:text-xl" dangerouslySetInnerHTML={{ __html: k.h?.frage ?? k.frage }} />
          {opts ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-zinc-500">
                {k.einzeln
                  ? "Genau eine Antwort ist richtig."
                  : k.kreuze
                    ? `${maxPunkte(k)} richtige ${maxPunkte(k) === 1 ? "Antwort" : "Antworten"}. Mehr Kreuze als richtige Antworten = 0 Punkte.`
                    : "Alle richtigen Aussagen ankreuzen."}
              </p>
              {opts.map((o, i) => {
                const an = (gewaehlt[pos] ?? []).includes(i);
                return (
                  <button
                    key={i}
                    onClick={() => setGewaehlt((g) => ({ ...g, [pos]: an ? (g[pos] ?? []).filter((x) => x !== i) : k.einzeln ? [i] : [...(g[pos] ?? []), i] }))}
                    className={`flex gap-3 rounded-xl border-2 p-3 text-left transition-colors ${an ? "border-accent-500 bg-accent-50 dark:bg-accent-500/10" : "border-zinc-200 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800/60"}`}
                  >
                    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center ${k.einzeln ? "rounded-full" : "rounded-md"} border-2 text-[10px] font-bold ${an ? "border-accent-500 bg-accent-500 text-white" : "border-zinc-300 dark:border-zinc-600"}`}>{an ? "✓" : ""}</span>
                    <span className="font-medium" dangerouslySetInnerHTML={{ __html: o.html ?? o.text }} />
                  </button>
                );
              })}
            </div>
          ) : k.zahl ? (
            <div className="flex flex-col gap-1">
              <label className="text-xs text-zinc-500" htmlFor="sim-zahl">
                Lösungsfeld: nur das Ergebnis (Komma oder Punkt, ohne Einheit), gerundet auf 2 Nachkommastellen.
              </label>
              <input
                id="sim-zahl"
                inputMode="decimal"
                autoComplete="off"
                value={texte[pos] ?? ""}
                onChange={(e) => setTexte((t) => ({ ...t, [pos]: e.target.value }))}
                placeholder="Ergebnis"
                className="eingabe w-44 text-lg font-semibold tabular-nums"
              />
            </div>
          ) : (
            <textarea
              value={texte[pos] ?? ""}
              onChange={(e) => setTexte((t) => ({ ...t, [pos]: e.target.value }))}
              rows={Math.min(14, Math.max(5, (texte[pos] ?? "").split("\n").length + 2))}
              maxLength={4000}
              placeholder="Deine Antwort (Stichpunkte reichen, Rechenweg gern Zeile für Zeile)"
              className="eingabe resize-y leading-relaxed"
            />
          )}
          <div className="flex justify-between gap-2">
            <button className="knopf-2" disabled={pos === 0} onClick={() => setPos((x) => Math.max(0, x - 1))}>
              ← Zurück
            </button>
            {pos < karten.length - 1 ? (
              <button className="knopf" onClick={() => setPos((x) => x + 1)}>
                Weiter →
              </button>
            ) : (
              <button className="knopf" onClick={() => setAbgabeFrage(true)}>
                Fertig, abgeben
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (phase === "korrektur") {
    const zuKorrigieren = offeneIdx.filter((i) => (texte[i] ?? "").trim());
    return (
      <div className="flex flex-col gap-3">
        <div className="karte flex flex-col gap-2">
          <p className="font-semibold">Abgegeben ✓ Jetzt wird korrigiert.</p>
          <p className="text-sm text-zinc-500">
            Multiple Choice ist schon korrigiert.{" "}
            {zuKorrigieren.length
              ? `Bei ${zuKorrigieren.length} offenen Antworten entscheidest du (ehrlich!) oder lässt die KI korrigieren.`
              : "Es gibt keine offenen Antworten zu korrigieren."}
          </p>
          <div className="flex flex-wrap gap-2">
            {kiDa && zuKorrigieren.some((i) => !bewertung[i]) && (
              <button className="knopf" onClick={alleKi} disabled={Object.values(ki).includes("laeuft")}>
                {Object.values(ki).includes("laeuft") ? "KI korrigiert …" : "✨ Alles von der KI korrigieren lassen"}
              </button>
            )}
            <button className={fehlend ? "knopf-2" : "knopf"} onClick={auswerten} disabled={speichern}>
              {speichern ? "Rechne …" : fehlend ? `Note berechnen (${fehlend} offen = falsch)` : "🎓 Note berechnen"}
            </button>
          </div>
        </div>
        {zuKorrigieren.map((i) => {
          const k = karten[i];
          const e = ki[i];
          return (
            <div key={i} className="karte flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>
                  Frage {i + 1} · {maxPunkte(k)} P.
                </span>
                {bewertung[i] && <span className="chip">{B_TEXT[bewertung[i]]}</span>}
              </div>
              <div className="font-semibold" dangerouslySetInnerHTML={{ __html: k.h?.frage ?? k.frage }} />
              <div className="rounded-xl bg-zinc-50 p-3 text-sm whitespace-pre-wrap dark:bg-zinc-800/60">
                <p className="mb-1 text-xs font-semibold text-zinc-500">Deine Antwort</p>
                {texte[i]}
              </div>
              <details className="text-sm">
                <summary className="cursor-pointer text-zinc-500">Musterlösung</summary>
                {k.h?.schritte?.map((s, j) => <div key={j} className="mt-1" dangerouslySetInnerHTML={{ __html: `${j + 1}. ${s}` }} />)}
                <div className="mt-2 border-l-4 border-accent-400 pl-3" dangerouslySetInnerHTML={{ __html: k.h?.antwort ?? k.antwort }} />
              </details>
              {e && e !== "laeuft" && e !== "fehler" && (
                <p className="rounded-xl bg-violet-50 p-3 text-sm dark:bg-violet-500/10">
                  ✨ <b>{B_TEXT[e.bewertung]}</b>: {e.feedback}
                  {e.fehlt ? <span className="block text-zinc-500">Fehlt: {e.fehlt}</span> : null}
                </p>
              )}
              {e === "fehler" && <p className="text-sm text-red-600">KI hat gerade nicht geklappt, bitte selbst bewerten.</p>}
              <div className="flex flex-wrap gap-2">
                <Segment
                  name="Selbst bewerten"
                  wert={bewertung[i] ?? ""}
                  onChange={(b) => setBewertung((x) => ({ ...x, [i]: b as SimBewertung }))}
                  optionen={(["falsch", "teilweise", "richtig"] as SimBewertung[]).map((b) => ({ wert: b, text: B_TEXT[b] }))}
                />
                {kiDa && !e && (
                  <button className="chip !px-3 !py-1.5 !text-sm" onClick={() => kiPruefen(i)}>
                    ✨ KI fragen
                  </button>
                )}
                {e === "laeuft" && <span className="text-sm text-zinc-500">KI liest …</span>}
              </div>
            </div>
          );
        })}
        {zuKorrigieren.length > 2 && (
          <button className="knopf self-start" onClick={auswerten} disabled={speichern}>
            {speichern ? "Rechne …" : "🎓 Note berechnen"}
          </button>
        )}
      </div>
    );
  }

  // ---- Ergebnis
  const e = simErgebnis(details.map((d) => ({ ...d, b: d.b ?? "falsch" })));
  const proThema = new Map<string, { thema: string; p: number; max: number }>();
  karten.forEach((k, i) => {
    const key = k.thema ?? "Sonstiges";
    const x = proThema.get(key) ?? { thema: key, p: 0, max: 0 };
    x.max += details[i].max;
    x.p += details[i].p ?? punkteFuer(details[i].b, details[i].max);
    proThema.set(key, x);
  });
  const dauer = startAt && abgegebenAm ? Math.round((abgegebenAm - startAt) / 60000) : null;
  return (
    <div className="flex flex-col gap-3">
      <div className="karte flex flex-col items-center gap-1 py-8 text-center">
        <p className="text-sm text-zinc-500">Deine Note</p>
        <p className={`text-6xl font-bold tabular-nums ${notenFarbe(e.note)}`}>{noteText(e.note)}</p>
        <p className="mt-1 font-semibold">{e.note <= 4 ? "✅ Bestanden" : "❌ Noch nicht bestanden"}</p>
        <p className="text-sm text-zinc-500">
          {String(e.punkte).replace(".", ",")} von {e.gesamt} Punkten ({Math.round(e.prozent)} %)
          {dauer !== null ? ` · ${dauer} von ${minuten} Minuten` : ""}
        </p>
        {verlassen > 0 && <p className="text-sm text-amber-600">Du hast die App {verlassen}× verlassen. In der echten Klausur geht das nicht 😉</p>}
        {ergebnis?.ok && <p className="text-sm text-emerald-600">+{ergebnis.xp} XP</p>}
        {ergebnis && !ergebnis.ok && <p className="text-sm text-red-600">Konnte nicht gespeichert werden (Internet?).</p>}
      </div>

      {runde && <Vergleich rundeId={runde.id} personen={runde.personen} ichId={runde.ichId} />}

      <div className="karte flex flex-col gap-2">
        <h2 className="abschnitt">Nach Thema</h2>
        {[...proThema.values()]
          .sort((a, b) => a.p / a.max - b.p / b.max)
          .map((x) => (
            <div key={x.thema} className="flex items-center gap-3 text-sm">
              <span className="min-w-0 flex-1 truncate">{x.thema}</span>
              <span className="balken h-2 w-24 sm:w-40">
                <span className="absolute inset-y-0 left-0 rounded-full bg-accent-500" style={{ width: `${(x.p / x.max) * 100}%` }} />
              </span>
              <span className="w-12 text-right tabular-nums text-zinc-500">{Math.round((x.p / x.max) * 100)} %</span>
            </div>
          ))}
      </div>

      <details className="karte">
        <summary className="cursor-pointer font-semibold">Alle Fragen mit Lösung</summary>
        <ol className="mt-3 flex flex-col gap-4">
          {karten.map((k, i) => (
            <li key={i} className="flex flex-col gap-1 border-t border-zinc-100 pt-3 text-sm dark:border-zinc-800">
              <span className="text-xs text-zinc-500">
                Frage {i + 1} · {details[i].b ? B_TEXT[details[i].b!] : "✗ Falsch"}
              </span>
              <div className="font-medium" dangerouslySetInnerHTML={{ __html: k.h?.frage ?? k.frage }} />
              {k.optionen?.map((o, j) => (
                <div key={j} className={o.richtig ? "text-emerald-700 dark:text-emerald-400" : (gewaehlt[i] ?? []).includes(j) ? "text-red-600 line-through" : "text-zinc-500"}>
                  {(gewaehlt[i] ?? []).includes(j) ? "☒" : "☐"} <span dangerouslySetInnerHTML={{ __html: o.html ?? o.text }} />
                </div>
              ))}
              {k.zahl && (
                <div>
                  Deine Eingabe: <b>{(texte[i] ?? "").trim() || "leer"}</b> · richtig: <b className="text-emerald-700 dark:text-emerald-400">{zahlText(k.zahl.wert)}</b>
                </div>
              )}
              <div className="border-l-4 border-accent-400 pl-3 text-zinc-600 dark:text-zinc-300" dangerouslySetInnerHTML={{ __html: k.h?.antwort ?? k.antwort }} />
            </li>
          ))}
        </ol>
      </details>

      <div className="flex flex-wrap gap-2">
        <a href={`/lernen/simulation?kurs=${p.kursId}`} className="knopf">
          Neue Simulation
        </a>
        <Link href={`/lernen/wiederholen?kurs=${p.kursId}`} className="knopf-2">
          Fehler wiederholen
        </Link>
        <Link href="/lernen/simulation/verlauf" className="knopf-2">
          Verlauf und Schnitt
        </Link>
        {runde && (
          <Link href="/lernen/simulation/vergleich" className="knopf-2">
            Vergleich
          </Link>
        )}
        <Link href="/lernen/noten" className="knopf-2">
          Notenrechner
        </Link>
      </div>
    </div>
  );
}

/** Rückmeldung der KI für den Verlauf (kurz) */
function kiText(e: KiErgebnis | "laeuft" | "fehler" | undefined) {
  if (!e || e === "laeuft" || e === "fehler") return undefined;
  return [e.feedback, e.fehlt ? `Fehlt: ${e.fehlt}` : ""].filter(Boolean).join(" ").slice(0, 600) || undefined;
}

function Kopieren() {
  const [ok, setOk] = useState(false);
  return (
    <button
      className="knopf-2 self-start !py-1.5"
      onClick={() => navigator.clipboard?.writeText(window.location.href).then(() => (setOk(true), setTimeout(() => setOk(false), 1500)))}
    >
      {ok ? "✓ Link kopiert" : "🔗 Link kopieren"}
    </button>
  );
}

/** Vergleich in der gemeinsamen Simulation (aktualisiert sich, sobald die anderen fertig sind) */
function Vergleich({ rundeId, personen, ichId }: { rundeId: string; personen: Person[]; ichId: string }) {
  const [liste, setListe] = useState<Awaited<ReturnType<typeof rundenErgebnisse>>>([]);
  const aktiv = useRef(true);
  useEffect(() => {
    aktiv.current = true;
    const holen = () => rundenErgebnisse(rundeId).then((l) => aktiv.current && setListe(l)).catch(() => {});
    holen();
    const sb = browserClient();
    const kanal = sb.channel(`sim-erg-${rundeId}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "simulationen", filter: `runde_id=eq.${rundeId}` }, holen).subscribe();
    const id = setInterval(holen, 10_000);
    return () => {
      aktiv.current = false;
      clearInterval(id);
      sb.removeChannel(kanal);
    };
  }, [rundeId]);
  const zeilen = personen
    .map((x) => ({ ...x, e: liste.filter((l) => l.user_id === x.id).sort((a, b) => Number(a.note) - Number(b.note))[0] }))
    .sort((a, b) => (a.e ? Number(a.e.note) : 9) - (b.e ? Number(b.e.note) : 9) || (b.e ? Number(b.e.punkte) : 0) - (a.e ? Number(a.e.punkte) : 0));
  return (
    <div className="karte flex flex-col gap-2">
      <h2 className="abschnitt">Vergleich</h2>
      {zeilen.map((z, i) => (
        <div key={z.id} className="flex items-center gap-3 text-sm">
          <span className="w-6 text-center">{z.e ? ["🥇", "🥈", "🥉"][i] ?? "" : "⏳"}</span>
          <span className={`flex-1 ${z.id === ichId ? "font-semibold" : ""}`}>{z.id === ichId ? "Du" : z.name}</span>
          {z.e ? (
            <>
              <span className="tabular-nums text-zinc-500">
                {String(Number(z.e.punkte)).replace(".", ",")}/{Number(z.e.gesamt)} P. · {Math.round(z.e.dauer_sek / 60)} min
              </span>
              <b className={`w-10 text-right ${notenFarbe(Number(z.e.note))}`}>{noteText(Number(z.e.note))}</b>
            </>
          ) : (
            <span className="text-zinc-400">schreibt noch …</span>
          )}
        </div>
      ))}
    </div>
  );
}
