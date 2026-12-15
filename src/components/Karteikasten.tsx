"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Schalter } from "@/components/Auswahl";
import { FokusKnopf } from "@/components/LernHinweise";
import { kartenSenden, merkeKarte } from "@/lib/offline";
import Link from "next/link";
import { karteBewerten } from "@/app/lernen/karteikarten/actions";
import { lernzeitPlus } from "@/app/lernen/actions";
import type { Quelle } from "@/lib/karteikarten";

export type KastenKarte = {
  schluessel: string;
  quelle: Quelle;
  courseId: string | null;
  vorneHtml: string;
  hintenHtml: string;
  info?: string;
  link?: string;
  farbe: string;
  fachName?: string;
  /** Fach der Lernkartei vor dieser Runde (0 = neu) */
  fach: number;
};

const XP = { richtig: 10, falsch: 2 } as const;
const QUELLE_EMOJI: Record<Quelle, string> = { begriff: "📖", ki: "✨", eigen: "✍️" };

/**
 * Karteikarten lernen: Karte antippen (oder Leertaste) dreht sie um, dann rechts wischen / → = gewusst, links / ← = nochmal.
 * „Nochmal“-Karten kommen am Ende der Runde wieder dran, bis sie sitzen.
 */
export function Karteikasten({ karten, ende }: { karten: KastenKarte[]; ende?: ReactNode }) {
  const [reihe, setReihe] = useState(() => karten.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [offen, setOffen] = useState(false);
  const [umgekehrt, setUmgekehrt] = useState(false);
  const [zug, setZug] = useState(0);
  const [weg, setWeg] = useState<0 | 1 | -1>(0);
  const [ergebnis, setErgebnis] = useState<Map<number, { richtig: number; falsch: number }>>(new Map());
  const [fehler, setFehler] = useState(false);

  useEffect(() => {
    try {
      setUmgekehrt(localStorage.getItem("karteikarten-umgekehrt") === "1");
    } catch {}
  }, []);
  const umdrehen = () => {
    const n = !umgekehrt;
    setUmgekehrt(n);
    setOffen(false);
    try {
      localStorage.setItem("karteikarten-umgekehrt", n ? "1" : "0");
    } catch {}
  };

  const idx = reihe[pos];
  const k = idx === undefined ? undefined : karten[idx];
  const fertig = pos >= reihe.length;

  // ---- Lernzeit: Zeit zwischen zwei Bewertungen (max. 2 Minuten) zählt für den Kurs der Karte ----
  const letzte = useRef(Date.now());
  const zeitProKurs = useRef(new Map<string, number>());
  const zeitSenden = useCallback(() => {
    for (const [kurs, sek] of zeitProKurs.current) if (sek >= 5) lernzeitPlus(kurs, Math.min(sek, 600)).catch(() => {});
    zeitProKurs.current.clear();
  }, []);
  useEffect(() => {
    const id = setInterval(zeitSenden, 60_000);
    const versteckt = () => document.visibilityState === "hidden" && zeitSenden();
    document.addEventListener("visibilitychange", versteckt);
    return () => (clearInterval(id), document.removeEventListener("visibilitychange", versteckt), zeitSenden());
  }, [zeitSenden]);

  // offline gemerkte Bewertungen nachreichen
  useEffect(() => {
    const los = () => kartenSenden((a) => karteBewerten(a.quelle as Parameters<typeof karteBewerten>[0], a.schluessel, a.courseId, a.bewertung));
    los();
    window.addEventListener("online", los);
    return () => window.removeEventListener("online", los);
  }, []);

  const bewerten = useCallback(
    (b: "richtig" | "falsch") => {
      if (!k || idx === undefined || weg) return;
      const sek = Math.min((Date.now() - letzte.current) / 1000, 120);
      letzte.current = Date.now();
      if (k.courseId) zeitProKurs.current.set(k.courseId, (zeitProKurs.current.get(k.courseId) ?? 0) + sek);
      // offline: merken und später nachreichen
      if (typeof navigator !== "undefined" && !navigator.onLine) merkeKarte({ quelle: k.quelle, schluessel: k.schluessel, courseId: k.courseId, bewertung: b });
      else
        karteBewerten(k.quelle, k.schluessel, k.courseId, b)
          .then((r) => !r.ok && setFehler(true))
          .catch(() => merkeKarte({ quelle: k.quelle, schluessel: k.schluessel, courseId: k.courseId, bewertung: b }));
      setErgebnis((alt) => {
        const m = new Map(alt);
        const e = m.get(idx) ?? { richtig: 0, falsch: 0 };
        m.set(idx, { ...e, [b]: e[b] + 1 });
        return m;
      });
      setWeg(b === "richtig" ? 1 : -1);
      setTimeout(() => {
        if (b === "falsch") setReihe((r) => [...r, idx]);
        setPos((p) => p + 1);
        setOffen(false);
        setZug(0);
        setWeg(0);
      }, 220);
    },
    [k, idx, weg],
  );

  // ---- Tastatur am PC ----
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (fertig || !k || e.metaKey || e.ctrlKey || e.altKey) return;
      const ziel = e.target as HTMLElement | null;
      if (ziel && (ziel.tagName === "INPUT" || ziel.tagName === "TEXTAREA" || ziel.isContentEditable)) return;
      if (ziel?.closest('[role="dialog"], [aria-haspopup], [role="switch"], [role="radiogroup"]')) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setOffen((o) => !o);
      } else if (offen && (e.key === "ArrowRight" || e.key === "2" || e.key === "3")) {
        e.preventDefault();
        bewerten("richtig");
      } else if (offen && (e.key === "ArrowLeft" || e.key === "1")) {
        e.preventDefault();
        bewerten("falsch");
      }
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, [fertig, k, offen, bewerten]);

  // ---- Wischen (iPad/iPhone/Maus): nach dem Umdrehen rechts = gewusst, links = nochmal ----
  const wisch = useRef<{ x: number; y: number; bewegt: boolean } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    wisch.current = { x: e.clientX, y: e.clientY, bewegt: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!wisch.current || !offen) return;
    const dx = e.clientX - wisch.current.x;
    if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - wisch.current.y)) {
      wisch.current.bewegt = true;
      setZug(dx);
    }
  };
  const onPointerUp = () => {
    const w = wisch.current;
    wisch.current = null;
    if (!w) return;
    if (!w.bewegt) {
      // Tippen/Klicken dreht um (Text markieren bleibt möglich: nur ohne Auswahl)
      if (!window.getSelection()?.toString()) setOffen((o) => !o);
      return;
    }
    if (zug > 90) bewerten("richtig");
    else if (zug < -90) bewerten("falsch");
    else setZug(0);
  };

  const gesamt = karten.length;
  const erledigt = [...ergebnis.entries()].filter(([i]) => !reihe.slice(pos).includes(i)).length;
  const gewusstErst = [...ergebnis.values()].filter((e) => e.falsch === 0).length;
  const xp = [...ergebnis.values()].reduce((s, e) => s + e.richtig * XP.richtig + e.falsch * XP.falsch, 0);

  if (!gesamt) return null;

  if (fertig)
    return (
      <div className="karte karte-rein flex flex-col items-center gap-3 py-8 text-center">
        <div className="text-5xl">{gewusstErst === gesamt ? "🏆" : gewusstErst >= gesamt / 2 ? "💪" : "🌱"}</div>
        <h2 className="text-xl font-semibold">Runde geschafft!</h2>
        <p className="text-sm text-zinc-500">
          {gesamt} {gesamt === 1 ? "Karte" : "Karten"}, davon {gewusstErst} auf Anhieb gewusst. Alles andere hast du so lange wiederholt, bis es saß.
        </p>
        <span className="rounded-full bg-accent-50 px-3 py-1 text-sm font-semibold text-accent-700 dark:bg-accent-500/15 dark:text-accent-300">+{xp} XP</span>
        {fehler && <p className="text-xs text-red-600">Einige Antworten konnten nicht gespeichert werden (kein Internet?).</p>}
        {ende}
      </div>
    );

  const vorne = umgekehrt ? k!.hintenHtml : k!.vorneHtml;
  const hinten = umgekehrt ? k!.vorneHtml : k!.hintenHtml;
  const drehung = offen ? 180 : 0;
  const verschiebung = weg ? weg * 600 : zug;

  return (
    <div className="flex flex-col gap-3">
      {/* Fortschritt */}
      <div className="flex items-center gap-3">
        <span className="balken h-2 flex-1">
          <span className="absolute inset-y-0 left-0 rounded-full bg-accent-500 transition-all duration-300" style={{ width: `${(erledigt / gesamt) * 100}%` }} />
        </span>
        <span className="text-xs tabular-nums text-zinc-500">
          {erledigt}/{gesamt}
          {reihe.length - pos > gesamt - erledigt ? ` · ${reihe.length - pos - (gesamt - erledigt)} nochmal` : ""}
        </span>
        <Schalter an={umgekehrt} onChange={umdrehen} text="Rückseite zuerst" titel="Rückseite zuerst zeigen (z. B. Definition → Begriff)" />
        <span className="hidden sm:contents">
          <FokusKnopf />
        </span>
      </div>

      {/* Karte mit Flip */}
      <div
        key={`${pos}-${idx}`}
        className="karte-rein relative cursor-pointer select-none touch-pan-y"
        style={{ perspective: "1400px" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => ((wisch.current = null), setZug(0))}
        role="button"
        aria-label={offen ? "Karte zurückdrehen" : "Karte umdrehen"}
      >
        <div
          className="grid"
          style={{
            transform: `translateX(${verschiebung}px) rotate(${verschiebung / 25}deg)`,
            transition: zug && !weg ? "none" : "transform 0.22s ease-out, opacity 0.22s",
            opacity: weg ? 0 : 1,
          }}
        >
          <div
            className="grid [grid-area:1/1] transition-transform duration-500 motion-reduce:duration-0"
            style={{ transformStyle: "preserve-3d", transform: `rotateY(${drehung}deg)` }}
          >
            <Seite farbe={k!.farbe} kopf={<Kopf k={k!} seite={umgekehrt ? "Rückseite" : "Vorderseite"} />} html={vorne} gross={!umgekehrt && k!.quelle === "begriff"} />
            <Seite
              farbe={k!.farbe}
              hinten
              kopf={<Kopf k={k!} seite={umgekehrt ? "Vorderseite" : "Rückseite"} />}
              html={hinten}
              gross={umgekehrt && k!.quelle === "begriff"}
              fuss={
                k!.link ? (
                  <Link href={k!.link} target="_blank" className="text-xs font-medium text-accent-600 hover:underline dark:text-accent-400" onClick={(e) => e.stopPropagation()}>
                    {k!.quelle === "begriff" ? "Ganze Erklärung ›" : "Im Thema nachlesen ›"}
                  </Link>
                ) : null
              }
            />
          </div>
          {/* Wisch-Hinweis */}
          {zug !== 0 && (
            <span
              className={`pointer-events-none absolute top-4 z-10 rounded-lg px-3 py-1 text-sm font-bold ${zug > 0 ? "right-4 bg-emerald-500 text-white" : "left-4 bg-red-500 text-white"}`}
              style={{ opacity: Math.min(Math.abs(zug) / 90, 1) }}
            >
              {zug > 0 ? "✓ Gewusst" : "↺ Nochmal"}
            </span>
          )}
        </div>
      </div>

      {offen ? (
        <div className="antwort-rein grid grid-cols-2 gap-2">
          <button className="rounded-xl bg-red-50 px-2 py-3 text-sm font-semibold text-red-700 ring-1 ring-red-200 transition hover:bg-red-100 active:scale-[0.97] dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30" onClick={() => bewerten("falsch")}>
            ↺ Nochmal <Taste>←</Taste>
          </button>
          <button className="rounded-xl bg-emerald-50 px-2 py-3 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 transition hover:bg-emerald-100 active:scale-[0.97] dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30" onClick={() => bewerten("richtig")}>
            ✓ Gewusst <Taste>→</Taste>
          </button>
        </div>
      ) : (
        <button className="knopf w-full !py-3" onClick={() => setOffen(true)}>
          Umdrehen <Taste>Leertaste</Taste>
        </button>
      )}
      <p className="text-center text-xs text-zinc-400">
        <span className="lg:hidden">Antippen dreht die Karte um. Danach nach rechts wischen = gewusst, nach links = nochmal.</span>
        <span className="hidden lg:inline">Leertaste oder Klick dreht um, dann → gewusst, ← nochmal. Du kannst die Karte auch zur Seite ziehen.</span>
      </p>
    </div>
  );
}

function Kopf({ k, seite }: { k: KastenKarte; seite: string }) {
  // Fach steht schon farbig davor → in der Info nicht wiederholen
  const info = k.info
    ?.split(" · ")
    .filter((x) => x !== k.fachName)
    .join(" · ");
  return (
    <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
      <span className="min-w-0 truncate">
        {QUELLE_EMOJI[k.quelle]} {k.fachName ? <b className="font-semibold" style={{ color: k.farbe }}>{k.fachName}</b> : null}
        {info ? <span className="ml-1">· {info}</span> : null}
      </span>
      <span className="shrink-0">
        {k.fach === 0 ? "neu" : `Fach ${k.fach}`} · {seite}
      </span>
    </div>
  );
}

function Seite({ html, kopf, fuss, farbe, hinten, gross }: { html: string; kopf: ReactNode; fuss?: ReactNode; farbe: string; hinten?: boolean; gross?: boolean }) {
  return (
    <div
      className={`karte !p-5 sm:!p-7 flex min-h-[15rem] sm:min-h-[18rem] flex-col gap-3 [grid-area:1/1] border-t-4 ${hinten ? "bg-zinc-50 dark:!bg-zinc-900" : ""}`}
      style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: hinten ? "rotateY(180deg)" : undefined, borderTopColor: farbe }}
    >
      {kopf}
      <div className="flex flex-1 items-center justify-center">
        <div
          className={`prosa w-full ${html.replace(/<[^>]+>/g, "").length > 160 ? "text-left" : "text-center"} ${gross ? "text-2xl font-semibold tracking-tight sm:text-3xl" : "text-base sm:text-lg"}`}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
      {fuss && <div className="text-center">{fuss}</div>}
    </div>
  );
}

function Taste({ children }: { children: ReactNode }) {
  return <kbd className="ml-1 hidden rounded border border-current/25 px-1 py-px font-sans text-[10px] font-medium opacity-60 lg:inline">{children}</kbd>;
}
