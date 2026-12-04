"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import type { Karte } from "@/components/Abfrage";
import { browserClient } from "@/lib/supabase/browser";
import { ablehnen, alsHerausforderung, beitreten, bereit, duellStand, einloggen, revanche, selbstBewerten, weiter } from "@/app/duell/actions";
import { eigenerStand, gewinner, livePhase, summe, WARTEN_NACH_FRIST_MS, type Bewertung, type Duell, type DuellAntwort } from "@/lib/duell";
import { jokerEinsetzen } from "@/app/shop/actions";
import { Stupsen } from "@/components/Stupsen";
import { fuenfzigFuenfzig } from "@/lib/shop";

type Person = { id: string; name: string; farbe: string };
type Stand = { duell: Duell | null; antworten: DuellAntwort[]; jetzt: number };

const esc = (s: string) => (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
const BEW_TEXT: Record<Bewertung, string> = { richtig: "✓ gewusst", teilweise: "~ teilweise", falsch: "✗ nicht gewusst" };
const BEW_FARBE: Record<Bewertung, string> = { richtig: "text-emerald-600 dark:text-emerald-400", teilweise: "text-amber-600 dark:text-amber-400", falsch: "text-red-600 dark:text-red-400" };

const JOKER = [
  { id: "joker-5050", emoji: "✂️", name: "50:50" },
  { id: "joker-zeit", emoji: "⏳", name: "+15 s" },
  { id: "joker-doppelt", emoji: "✖️", name: "Doppelt" },
];

export function DuellSpiel({
  start,
  karten,
  ich,
  gegner,
  joker: jokerStart = {},
  benutzt: benutztStart = [],
  sticker = {},
}: {
  start: Stand;
  karten: Karte[];
  ich: Person;
  gegner: Person;
  /** Joker im Vorrat (Shop) */
  joker?: Record<string, number>;
  /** schon eingesetzt: "art:idx" */
  benutzt?: string[];
  /** gekaufte Sticker (für nach dem Duell) */
  sticker?: Record<string, { emoji: string; text: string }>;
}) {
  const [jokerVorrat, setJokerVorrat] = useState(jokerStart);
  const [benutzt, setBenutzt] = useState<string[]>(benutztStart);
  const [jokerFehler, setJokerFehler] = useState<string | null>(null);
  const router = useRouter();
  const [stand, setStand] = useState<Stand>(start);
  const [versatz, setVersatz] = useState(start.jetzt - Date.now()); // Serverzeit − Gerätezeit
  const [jetzt, setJetzt] = useState(() => Date.now() + versatz);
  const [gewaehlt, setGewaehlt] = useState<number[]>([]);
  const [sendet, setSendet] = useState(false);
  // Offene Fragen: freiwillig Antwort eintippen, die KI prüft sie (wie in der Abfrage)
  const [eingabe, setEingabe] = useState("");
  const [kiDa, setKiDa] = useState(false);
  const [ki, setKi] = useState<{ idx: number; status: "laeuft" | "fehler"; text?: string } | null>(null);
  useEffect(() => {
    fetch("/api/bewerten")
      .then((r) => r.json())
      .then((j) => setKiDa(Boolean(j.ki)))
      .catch(() => {});
  }, []);
  const holen = useRef<() => void>(() => {});

  const d = stand.duell;
  const antworten = stand.antworten;

  // ---- Stand vom Server holen (bei jeder Änderung über Realtime, sonst regelmäßig) ----
  const laden = useCallback(async () => {
    const t0 = Date.now();
    const s = await duellStand(start.duell!.id).catch(() => null);
    if (!s) return;
    const t1 = Date.now();
    setVersatz(s.jetzt - (t0 + t1) / 2);
    setStand(s);
  }, [start.duell]);
  holen.current = laden;

  useEffect(() => {
    if (!d) return;
    const sb = browserClient();
    const kanal = sb
      .channel(`duell-${d.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "duelle", filter: `id=eq.${d.id}` }, () => holen.current())
      .on("postgres_changes", { event: "*", schema: "public", table: "duell_antworten", filter: `duell_id=eq.${d.id}` }, () => holen.current())
      .subscribe();
    return () => {
      sb.removeChannel(kanal);
    };
  }, [d?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const vorbei = !d || ["fertig", "abgelehnt", "abgebrochen"].includes(d.status);
  useEffect(() => {
    if (vorbei) return;
    // Sicherheitsnetz, falls Live-Updates nicht ankommen
    const id = setInterval(() => holen.current(), d?.modus === "live" ? 2500 : 8000);
    const sichtbar = () => document.visibilityState === "visible" && holen.current();
    document.addEventListener("visibilitychange", sichtbar);
    return () => (clearInterval(id), document.removeEventListener("visibilitychange", sichtbar));
  }, [vorbei, d?.modus]);

  useEffect(() => {
    const id = setInterval(() => setJetzt(Date.now() + versatz), 200);
    return () => clearInterval(id);
  }, [versatz]);

  // ---- Welche Frage, welche Phase? ----
  const n = d?.fragen.length ?? 0;
  const live = d?.modus === "live";
  const meinStand = eigenerStand(antworten, ich.id, n);
  const idx = live ? (d?.frage ?? 0) : meinStand;
  const meine = antworten.find((a) => a.user_id === ich.id && a.idx === idx);
  const seine = antworten.find((a) => a.user_id === gegner.id && a.idx === idx);
  const phase = !d
    ? "vorbei"
    : live
      ? livePhase(d, antworten, jetzt)
      : d.status === "fertig"
        ? "ende"
        : d.status !== "laeuft"
          ? "vorbei"
          : meinStand >= n
            ? "warten"
            : meine
              ? "aufloesung"
              : "frage";
  const k = karten[idx];
  const mc = !!k?.optionen?.length;

  // Herausforderung: Zeit pro Frage läuft ab Anzeige auf diesem Gerät
  const [lokalStart, setLokalStart] = useState<{ idx: number; t: number }>({ idx: -1, t: 0 });
  useEffect(() => {
    if (!live && phase === "frage" && lokalStart.idx !== idx) setLokalStart({ idx, t: Date.now() });
  }, [live, phase, idx, lokalStart.idx]);
  useEffect(() => (setGewaehlt([]), setEingabe("")), [idx]);

  const frageStart = live ? (d?.frage_start ? Date.parse(d.frage_start) : 0) : lokalStart.idx === idx ? lokalStart.t + versatz : jetzt;
  const hatJoker = (art: string) => benutzt.includes(`${art}:${idx}`);
  const frist = frageStart + ((d?.sekunden ?? 30) + (!live && hatJoker("joker-zeit") ? 15 : 0)) * 1000;
  const gestrichen = mc && hatJoker("joker-5050") ? fuenfzigFuenfzig(k!.optionen!, idx) : [];
  const joker = async (art: string) => {
    if (!d) return;
    setJokerFehler(null);
    const r = await jokerEinsetzen(d.id, idx, art).catch(() => ({ ok: false, fehler: "Hat nicht geklappt." }));
    if (!r.ok) return setJokerFehler(r.fehler ?? "Hat nicht geklappt.");
    setBenutzt((b) => [...b, `${art}:${idx}`]);
    setJokerVorrat((v) => ({ ...v, [art]: Math.max(0, (v[art] ?? 0) - 1) }));
    if (art === "joker-5050") setGewaehlt((g) => g.filter((i) => !fuenfzigFuenfzig(k!.optionen!, idx).includes(i)));
  };
  const rest = Math.max(0, frist - jetzt);

  const abschicken = useCallback(
    async (zeitAbgelaufen = false) => {
      if (!d || sendet || meine) return;
      setSendet(true);
      const ms = zeitAbgelaufen ? null : Math.max(0, Date.now() + versatz - frageStart);
      const text = !mc ? eingabe.trim() : "";
      await einloggen(d.id, idx, mc ? gewaehlt : null, ms, text || undefined).catch(() => null);
      await holen.current();
      setSendet(false);
      if (text && kiDa && k) {
        // KI bewertet die eingetippte Antwort, das Ergebnis zählt direkt (fair für beide)
        setKi({ idx, status: "laeuft" });
        try {
          const r = await fetch("/api/bewerten", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ frage: k.h?.frage ?? k.frage, musterloesung: k.h?.antwort ?? k.antwort, schritte: k.h?.schritte ?? k.schritte, antwort: text, afb: k.afb }),
          });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || !j.bewertung) throw new Error(j.fehler);
          const fb = [j.feedback, j.fehlt ? `Gefehlt hat: ${j.fehlt}` : ""].filter(Boolean).join(" ");
          await selbstBewerten(d.id, idx, j.bewertung as Bewertung, fb).catch(() => null);
          setKi(null);
          await holen.current();
        } catch {
          setKi({ idx, status: "fehler", text: "Die KI-Prüfung hat nicht geklappt. Bewerte dich bitte selbst." });
        }
      }
    },
    [d, sendet, meine, versatz, frageStart, idx, mc, gewaehlt, eingabe, kiDa, k],
  );

  // Zeit abgelaufen → einmal mit der aktuellen Auswahl einloggen (ohne Tempo-Bonus)
  const automatisch = useRef(-1);
  useEffect(() => {
    if (meine || sendet || automatisch.current === idx) return;
    if ((phase === "frage" && rest === 0 && frageStart > 0) || (live && phase === "aufloesung")) {
      automatisch.current = idx;
      abschicken(true);
    }
  }, [phase, rest, meine, frageStart, abschicken, live, sendet, idx]);

  const bewerten = async (b: Bewertung) => {
    if (!d) return;
    setSendet(true);
    await selbstBewerten(d.id, idx, b).catch(() => null);
    await holen.current();
    setSendet(false);
  };
  const naechste = async () => {
    if (!d) return;
    setSendet(true);
    await bereit(d.id, idx).catch(() => null);
    await holen.current();
    setSendet(false);
  };
  const ohneWarten = async () => {
    if (!d) return;
    await weiter(d.id, idx).catch(() => null);
    await holen.current();
  };

  // ---- Tastatur: 1–4 ankreuzen, Enter einloggen / weiter ----
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.closest("input, textarea")) return;
      const key = e.key.toLowerCase();
      if (phase === "frage" && !meine && mc) {
        const i = "1234".indexOf(key);
        if (i >= 0 && i < (k?.optionen?.length ?? 0)) {
          e.preventDefault();
          setGewaehlt((g) => (g.includes(i) ? g.filter((x) => x !== i) : [...g, i]));
          return;
        }
      }
      if (key === "enter" || key === " ") {
        if (phase === "frage" && !meine) (e.preventDefault(), abschicken());
        else if (phase === "aufloesung" && meine && !meine.bereit && (mc || meine.bewertung)) (e.preventDefault(), naechste());
      }
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });

  // Punkte: live nur aufgelöste Fragen zählen, Herausforderung nur Fragen, die ich schon gespielt habe
  // (die aktuelle Frage erst nach der Auflösung, sonst verrät die Punktzahl das Ergebnis)
  const sichtbar = (a: DuellAntwort) => phase === "ende" || phase === "warten" || a.idx < idx || (a.idx === idx && phase === "aufloesung");
  const punkteIch = antworten.filter((a) => a.user_id === ich.id && sichtbar(a)).reduce((s, a) => s + a.punkte, 0);
  const punkteEr = antworten.filter((a) => a.user_id === gegner.id && sichtbar(a)).reduce((s, a) => s + a.punkte, 0);

  if (!d) return <p className="karte">Duell nicht gefunden.</p>;

  return (
    <div className="flex flex-col gap-4">
      {/* Anzeigetafel */}
      <div className="karte relative flex items-center gap-3 overflow-hidden !py-3">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-accent-500/10 via-transparent to-orange-500/10" />
        <Spieler p={ich} punkte={punkteIch} du />
        <div className="relative flex flex-col items-center px-1 text-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">{live ? "📺 Live" : "📨 Herausforderung"}</span>
          <span className="text-sm font-medium">{phase === "ende" ? "Ende" : `Frage ${Math.min(idx + 1, n)}/${n}`}</span>
          <span className="max-w-32 truncate text-xs text-zinc-500 sm:max-w-48">{d.titel}{d.einsatz ? ` · ${d.einsatz} 🪙` : ""}</span>
        </div>
        <Spieler p={gegner} punkte={punkteEr} rechts />
      </div>

      {phase === "lobby" && (
        <Lobby
          d={d}
          ich={ich}
          gegner={gegner}
          beitreten={async () => (await beitreten(d.id), holen.current())}
          herausforderung={async () => (await alsHerausforderung(d.id), holen.current())}
          abbrechen={async () => (await ablehnen(d.id), router.push("/duell"))}
        />
      )}

      {phase === "countdown" && (
        <div className="karte grid place-items-center gap-2 !py-14 text-center">
          <p className="text-sm font-medium text-zinc-500">Frage {idx + 1} von {n}</p>
          <p key={Math.ceil((frageStart - jetzt) / 1000)} className="duell-zahl text-7xl font-black tabular-nums text-accent-600">
            {Math.max(1, Math.ceil((frageStart - jetzt) / 1000))}
          </p>
          {k?.thema && <p className="text-sm text-zinc-500">{k.thema}</p>}
        </div>
      )}

      {(phase === "frage" || phase === "aufloesung") && k && (
        <div key={idx} className="karte karte-rein flex flex-col gap-4 !p-5 sm:!p-7">
          {/* Timer */}
          {phase === "frage" && (
            <div className="flex items-center gap-3">
              <div className="balken h-2.5 flex-1">
                <span
                  className={`absolute inset-y-0 left-0 rounded-full ${rest < 5000 ? "bg-red-500" : rest < 10000 ? "bg-amber-400" : "bg-accent-500"}`}
                  style={{ width: `${(rest / (d.sekunden * 1000)) * 100}%`, transition: "width 0.2s linear" }}
                />
              </div>
              <span className={`w-10 text-right text-sm font-bold tabular-nums ${rest < 5000 ? "text-red-600" : ""}`}>{Math.ceil(rest / 1000)} s</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
            <span className="truncate">{k.thema}</span>
            {live && phase === "frage" && (
              <span className={`chip shrink-0 ${seine ? "!bg-orange-100 !text-orange-800 dark:!bg-orange-500/15 dark:!text-orange-300" : ""}`}>
                {seine ? `⚡ ${gegner.name} hat geantwortet` : `${gegner.name} überlegt …`}
              </span>
            )}
          </div>
          <div className="text-lg font-semibold leading-snug sm:text-xl" dangerouslySetInnerHTML={{ __html: k.h?.frage ?? esc(k.frage) }} />

          {mc && (
            <div className="flex flex-col gap-2">
              {phase === "frage" && !meine && <p className="text-xs text-zinc-500">Alle richtigen Aussagen ankreuzen (eine oder mehrere).</p>}
              {k.optionen!.map((o, i) => {
                if (phase === "frage" && gestrichen.includes(i)) return <div key={i} className="rounded-xl border-2 border-dashed border-zinc-200 p-3 text-sm text-zinc-400 line-through dark:border-zinc-700">✂️ gestrichen</div>;
                const auf = phase === "aufloesung";
                const an = meine?.gewaehlt ? meine.gewaehlt.includes(i) : gewaehlt.includes(i);
                const erAn = !!seine?.gewaehlt?.includes(i);
                const farbe = !auf
                  ? an
                    ? "border-accent-500 bg-accent-50 dark:bg-accent-500/10"
                    : "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800/60"
                  : o.richtig
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10"
                    : an || erAn
                      ? "border-red-400 bg-red-50 dark:bg-red-500/10"
                      : "border-zinc-200 opacity-60 dark:border-zinc-700";
                return (
                  <button
                    key={i}
                    disabled={!!meine || phase !== "frage"}
                    onClick={() => setGewaehlt((g) => (g.includes(i) ? g.filter((x) => x !== i) : [...g, i]))}
                    className={`flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-colors ${farbe}`}
                  >
                    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 text-[10px] font-bold ${an ? "border-accent-500 bg-accent-500 text-white" : "border-zinc-300 text-zinc-400 dark:border-zinc-600"}`}>
                      {an ? "✓" : <span className="hidden lg:inline">{i + 1}</span>}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="font-medium" dangerouslySetInnerHTML={{ __html: o.html ?? esc(o.text) }} />
                      {auf && (o.erklaerungHtml || o.erklaerung) && <span className="mt-1 block text-sm text-zinc-600 dark:text-zinc-400" dangerouslySetInnerHTML={{ __html: o.erklaerungHtml ?? esc(o.erklaerung!) }} />}
                    </span>
                    {auf && (an || erAn) && (
                      <span className="flex shrink-0 -space-x-1.5">
                        {an && <Avatar name={ich.name} farbe={ich.farbe} groesse={22} />}
                        {erAn && <Avatar name={gegner.name} farbe={gegner.farbe} groesse={22} />}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {phase === "frage" && !mc && !meine && kiDa && (
            <textarea
              value={eingabe}
              onChange={(e) => setEingabe(e.target.value)}
              rows={3}
              maxLength={4000}
              placeholder="Deine Antwort (freiwillig) …"
              className="eingabe resize-y text-base"
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) (e.preventDefault(), abschicken());
              }}
            />
          )}
          {/* Joker aus dem Shop */}
          {phase === "frage" && !meine && JOKER.some((j) => (jokerVorrat[j.id] ?? 0) > 0 || hatJoker(j.id)) && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-zinc-500">Joker:</span>
              {JOKER.filter((j) => !(j.id === "joker-zeit" && live) && !(j.id === "joker-5050" && !mc)).map((j) =>
                hatJoker(j.id) ? (
                  <span key={j.id} className="chip !bg-accent-100 !text-accent-800 dark:!bg-accent-500/20 dark:!text-accent-200">
                    {j.emoji} {j.name} aktiv
                  </span>
                ) : (jokerVorrat[j.id] ?? 0) > 0 ? (
                  <button key={j.id} className="chip hover:ring-2 hover:ring-accent-300" onClick={() => joker(j.id)}>
                    {j.emoji} {j.name} <span className="text-[10px] opacity-70">×{jokerVorrat[j.id]}</span>
                  </button>
                ) : null,
              )}
              {jokerFehler && <span className="text-xs text-red-600">{jokerFehler}</span>}
            </div>
          )}
          {/* Frage-Phase: einloggen */}
          {phase === "frage" &&
            (meine ? (
              <p className="rounded-xl bg-zinc-50 p-3 text-center text-sm font-medium text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-300">
                🔒 Eingeloggt in {((meine.ms ?? 0) / 1000).toFixed(1)} s. Warte auf {gegner.name} …
              </p>
            ) : (
              <button className="knopf !py-3 text-base" disabled={sendet || (mc && !gewaehlt.length)} onClick={() => abschicken()}>
                {mc ? "🔒 Antwort einloggen" : eingabe.trim() ? "🔒 Antwort einloggen + KI prüfen lassen" : "💡 Ich hab meine Antwort – auflösen"}
              </button>
            ))}
          {phase === "frage" && !mc && !meine && (
            <p className="-mt-2 text-center text-xs text-zinc-500">
              {kiDa ? "Tippst du oben etwas ein, bewertet die KI deine Antwort. Sonst schätzt du dich nach dem Auflösen ehrlich selbst ein." : "Überleg dir die Antwort im Kopf (oder auf Papier), danach schätzt du dich ehrlich selbst ein."}
            </p>
          )}

          {/* Auflösung */}
          {phase === "aufloesung" && (
            <>
              {(!mc || k.antwort.trim()) && (
                <div className="antwort-rein rounded-xl border-l-4 border-accent-400 bg-zinc-50 p-4 leading-relaxed dark:bg-zinc-800/60" dangerouslySetInnerHTML={{ __html: k.h?.antwort ?? esc(k.antwort) }} />
              )}
              {k.h?.grafik && <div className="antwort-rein" dangerouslySetInnerHTML={{ __html: k.h.grafik }} />}

              {!mc && meine && !meine.bewertung && ki?.idx === idx && ki.status === "laeuft" && (
                <p className="rounded-xl bg-accent-50 p-3 text-center text-sm font-medium text-accent-700 dark:bg-accent-500/10 dark:text-accent-300">✨ Die KI prüft deine Antwort …</p>
              )}
              {!mc && meine && !meine.bewertung && ki?.idx === idx && ki.status === "fehler" && <p className="text-center text-sm text-amber-600">{ki.text}</p>}
              {!mc && meine && !meine.bewertung && !(ki?.idx === idx && ki.status === "laeuft") && (
                <div className="flex flex-col gap-2">
                  <p className="text-center text-sm font-medium">Ehrlich: Wie gut wusstest du es?</p>
                  <div className="grid grid-cols-3 gap-2">
                    {(["falsch", "teilweise", "richtig"] as Bewertung[]).map((b) => (
                      <button
                        key={b}
                        disabled={sendet}
                        onClick={() => bewerten(b)}
                        className={`rounded-xl px-2 py-3 text-sm font-semibold ring-1 transition active:scale-[0.97] ${
                          b === "richtig"
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30"
                            : b === "teilweise"
                              ? "bg-amber-50 text-amber-700 ring-amber-200 hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30"
                              : "bg-red-50 text-red-700 ring-red-200 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30"
                        }`}
                      >
                        {BEW_TEXT[b]} {b === "richtig" ? "+100" : b === "teilweise" ? "+50" : ""}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-2 sm:grid-cols-2">
                <Ergebnis p={ich} a={meine} du />
                <Ergebnis p={gegner} a={seine} live={live} />
              </div>

              {meine && (mc || meine.bewertung) && (
                meine.bereit ? (
                  <div className="flex flex-col items-center gap-2">
                    <p className="text-center text-sm text-zinc-500">Warte, bis {gegner.name} auch weiter will …</p>
                    {live && jetzt > frist + WARTEN_NACH_FRIST_MS && (
                      <button className="knopf-2" onClick={ohneWarten}>
                        Ohne {gegner.name} weiter
                      </button>
                    )}
                  </div>
                ) : (
                  <button className="knopf !py-3 text-base" disabled={sendet} onClick={naechste}>
                    {idx + 1 >= n ? "Zum Ergebnis 🏁" : "Nächste Frage →"}
                  </button>
                )
              )}
            </>
          )}
        </div>
      )}

      {phase === "warten" && (
        <div className="karte flex flex-col items-center gap-3 !py-10 text-center">
          <p className="text-4xl">📨</p>
          <p className="text-xl font-semibold">Fertig! Du hast {punkteIch} Punkte.</p>
          <p className="text-sm text-zinc-500">
            Jetzt ist {gegner.name} dran ({eigenerStand(antworten, gegner.id, n)}/{n} gespielt). Das Ergebnis siehst du, sobald {gegner.name} fertig ist.
          </p>
          <Link href="/duell" className="knopf-2">
            Zur Rangliste
          </Link>
        </div>
      )}

      {phase === "ende" && <Ende d={d} antworten={antworten} karten={karten} ich={ich} gegner={gegner} sticker={sticker} />}

      {phase === "vorbei" && (
        <div className="karte flex flex-col items-center gap-3 !py-10 text-center">
          <p className="text-4xl">🚪</p>
          <p className="text-lg font-semibold">{d.status === "abgelehnt" ? "Abgelehnt" : "Dieses Duell wurde abgebrochen."}</p>
          <Link href="/duell" className="knopf-2">
            Zurück
          </Link>
        </div>
      )}

      {(phase === "frage" || phase === "aufloesung") && (
        <p className="hidden text-center text-xs text-zinc-400 lg:block">Tastatur: 1–4 ankreuzen · Enter einloggen bzw. weiter</p>
      )}
    </div>
  );
}

function Spieler({ p, punkte, du = false, rechts = false }: { p: Person; punkte: number; du?: boolean; rechts?: boolean }) {
  return (
    <div className={`relative flex min-w-0 flex-1 items-center gap-2.5 ${rechts ? "flex-row-reverse text-right" : ""}`}>
      <Avatar name={p.name} farbe={p.farbe} groesse={44} />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-zinc-500">{du ? "Du" : p.name}</p>
        <p key={punkte} className="duell-punkte text-2xl font-black tabular-nums">
          {punkte}
        </p>
      </div>
    </div>
  );
}

function Ergebnis({ p, a, du = false, live = true }: { p: Person; a?: DuellAntwort; du?: boolean; live?: boolean }) {
  return (
    <div className="flex items-start gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/60">
      <Avatar name={p.name} farbe={p.farbe} groesse={28} />
      <div className="min-w-0 text-sm">
        <p className="font-medium">{du ? "Du" : p.name}</p>
        {a?.bewertung ? (
          <p className={`font-semibold ${BEW_FARBE[a.bewertung]}`}>
            {BEW_TEXT[a.bewertung]} <span className="tabular-nums">+{a.punkte}</span>
            {a.ms !== null && a.bewertung === "richtig" && a.punkte > 100 && <span className="ml-1 text-xs font-normal text-zinc-500">⚡ {(a.ms / 1000).toFixed(1)} s</span>}
          </p>
        ) : a ? (
          <p className="text-zinc-500">{du ? "bewerte dich" : "bewertet sich …"}</p>
        ) : (
          <p className="text-zinc-500">{live ? "keine Antwort" : "noch nicht gespielt"}</p>
        )}
        {a?.antwort && <p className="mt-1 line-clamp-4 text-zinc-600 italic dark:text-zinc-300">„{a.antwort}“</p>}
        {a?.feedback && <p className="mt-1 text-xs text-zinc-500">✨ {a.feedback}</p>}
      </div>
    </div>
  );
}

function Lobby({ d, ich, gegner, beitreten, herausforderung, abbrechen }: { d: Duell; ich: Person; gegner: Person; beitreten: () => void; herausforderung: () => void; abbrechen: () => void }) {
  const meins = d.von === ich.id;
  return (
    <div className="karte flex flex-col items-center gap-4 !py-10 text-center">
      <div className="flex items-center gap-4">
        <Avatar name={ich.name} farbe={ich.farbe} groesse={64} />
        <span className="text-2xl font-black text-zinc-300">VS</span>
        <span className={meins ? "animate-pulse" : ""}>
          <Avatar name={gegner.name} farbe={gegner.farbe} groesse={64} />
        </span>
      </div>
      {meins ? (
        <>
          <p className="text-xl font-semibold">Warte auf {gegner.name} …</p>
          <p className="max-w-md text-sm text-zinc-500">
            {gegner.name} sieht deine Einladung, sobald die App bei ihm offen ist. {d.fragen.length} Fragen, {d.sekunden} Sekunden pro Frage. Gerade keine Zeit? Dann schick es als Herausforderung, die {gegner.name} später spielt.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button className="knopf" onClick={herausforderung}>
              📨 Als Herausforderung schicken
            </button>
            <button className="knopf-2" onClick={abbrechen}>
              Abbrechen
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-xl font-semibold">{gegner.name} fordert dich live heraus!</p>
          <p className="text-sm text-zinc-500">
            {d.titel} · {d.fragen.length} Fragen · {d.sekunden} s pro Frage
          </p>
          {(!!d.einsatz || d.wette) && (
            <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
              Wette: {[d.einsatz ? `${d.einsatz} 🪙` : "", d.wette ?? ""].filter(Boolean).join(" + ")}
            </p>
          )}
          <div className="flex gap-2">
            <button className="knopf !px-6 !py-3 text-base" onClick={beitreten}>
              Los geht&apos;s!
            </button>
            <button className="knopf-2" onClick={abbrechen}>
              Ablehnen
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function Ende({ d, antworten, karten, ich, gegner, sticker }: { d: Duell; antworten: DuellAntwort[]; karten: Karte[]; ich: Person; gegner: Person; sticker: Record<string, { emoji: string; text: string }> }) {
  const router = useRouter();
  const [laeuft, setLaeuft] = useState(false);
  const g = gewinner(d, antworten);
  const a = summe(antworten, ich.id);
  const b = summe(antworten, gegner.id);
  const konfetti = useMemo(() => Array.from({ length: 24 }, (_, i) => ({ l: (i * 37) % 100, v: (i * 53) % 900, e: ["🎉", "⭐", "🏆", "✨"][i % 4] })), []);
  const bew = (uid: string, i: number) => antworten.find((x) => x.user_id === uid && x.idx === i);
  return (
    <div className="karte relative flex flex-col gap-5 overflow-hidden !p-5 sm:!p-7">
      {g === ich.id && (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {konfetti.map((c, i) => (
            <span key={i} className="duell-konfetti absolute -top-6 text-xl" style={{ left: `${c.l}%`, animationDelay: `${c.v}ms` }}>
              {c.e}
            </span>
          ))}
        </div>
      )}
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="text-5xl">{g === ich.id ? "🏆" : g ? "🥈" : "🤝"}</p>
        <p className="text-2xl font-bold">{g === ich.id ? "Du gewinnst!" : g ? `${gegner.name} gewinnt!` : "Unentschieden!"}</p>
        <p className="flex items-center gap-3 text-3xl font-black tabular-nums">
          <span style={{ color: ich.farbe }}>{a}</span>
          <span className="text-zinc-300">:</span>
          <span style={{ color: gegner.farbe }}>{b}</span>
        </p>
        <p className="text-sm text-zinc-500">{g === ich.id ? "Stark gespielt." : g ? "Revanche?" : "Gleichstand, das schreit nach Revanche."}</p>
        {(!!d.einsatz || d.wette) && (
          <div className="mt-1 flex flex-col items-center gap-1 rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-900 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/30">
            {!!d.einsatz && <span className="font-semibold">{!g ? `🪙 Wette unentschieden, jeder behält ${d.einsatz} Münzen` : g === ich.id ? `🪙 +${d.einsatz} Münzen gewonnen!` : `🪙 −${d.einsatz} Münzen an ${gegner.name}`}</span>}
            {d.wette && <span>{!g ? `🤝 Keiner schuldet: ${d.wette}` : g === ich.id ? `🎁 ${gegner.name} schuldet dir: ${d.wette}` : `🎁 Du schuldest ${gegner.name}: ${d.wette}`}</span>}
          </div>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-zinc-500">
              <th className="py-1 text-left font-medium">Frage</th>
              <th className="w-20 py-1 text-right font-medium">Du</th>
              <th className="w-20 py-1 text-right font-medium">{gegner.name}</th>
            </tr>
          </thead>
          <tbody>
            {karten.map((k, i) => {
              const x = bew(ich.id, i);
              const y = bew(gegner.id, i);
              return (
                <tr key={i} className="border-t border-zinc-100 dark:border-zinc-800">
                  <td className="py-2 pr-2">
                    <span className="line-clamp-2" dangerouslySetInnerHTML={{ __html: k.h?.frage ?? esc(k.frage) }} />
                  </td>
                  <td className={`py-2 text-right tabular-nums ${x?.bewertung ? BEW_FARBE[x.bewertung] : "text-zinc-400"}`}>{x ? `+${x.punkte}` : "–"}</td>
                  <td className={`py-2 text-right tabular-nums ${y?.bewertung ? BEW_FARBE[y.bewertung] : "text-zinc-400"}`}>{y ? `+${y.punkte}` : "–"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <button
          className="knopf"
          disabled={laeuft}
          onClick={async () => {
            setLaeuft(true);
            const r = await revanche(d.id);
            if (r.id) router.push(`/duell/${r.id}`);
            else setLaeuft(false);
          }}
        >
          🔁 Revanche
        </button>
        <Stupsen oben an={gegner.id} name={gegner.name} sticker={sticker} text={Object.keys(sticker).length ? "😏 Sticker schicken" : `👋 ${gegner.name} was sagen`} />
        <Link href="/duell" className="knopf-2">
          Zur Rangliste
        </Link>
      </div>
    </div>
  );
}
