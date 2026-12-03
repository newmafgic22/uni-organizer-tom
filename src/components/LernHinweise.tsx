"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase/browser";

type Runde = { id: string; von: string; start_at: string | null; minuten: number; created_at: string; courses: { name: string } | null };

/** Einladung zur gemeinsamen Prüfungs-Simulation (unten rechts, auf jeder Seite) */
export function SimEinladung() {
  const pfad = usePathname() ?? "";
  const router = useRouter();
  const [runden, setRunden] = useState<Runde[]>([]);
  const [ich, setIch] = useState<string | null>(null);
  const [weg, setWeg] = useState<string[]>([]);
  useEffect(() => {
    let aktiv = true;
    const sb = browserClient();
    sb.auth.getUser().then(({ data }) => aktiv && setIch(data.user?.id ?? null));
    const holen = async () => {
      const seit = new Date(Date.now() - 30 * 60_000).toISOString();
      const { data } = await sb.from("sim_runden").select("id, von, start_at, minuten, created_at, courses(name)").gte("created_at", seit).order("created_at", { ascending: false }).limit(5);
      if (aktiv) setRunden((data ?? []) as unknown as Runde[]);
    };
    holen();
    const kanal = sb.channel("sim-einladung").on("postgres_changes", { event: "*", schema: "public", table: "sim_runden" }, holen).subscribe();
    return () => {
      aktiv = false;
      sb.removeChannel(kanal);
    };
  }, []);
  const r = runden.find(
    (x) => x.von !== ich && ich && !weg.includes(x.id) && !pfad.startsWith("/lernen/simulation") && (!x.start_at || Date.parse(x.start_at) + x.minuten * 60_000 > Date.now()),
  );
  if (!r) return null;
  const fach = (r.courses?.name ?? "").replace(/\s*[\[(].*$/, "");
  return (
    <div className="karte-rein fixed right-4 bottom-24 z-40 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-violet-200 bg-white p-4 shadow-xl sm:bottom-6 dark:border-violet-500/40 dark:bg-zinc-900 print:hidden">
      <p className="duell-ping text-base font-semibold">📝 Gemeinsame Prüfungs-Simulation!</p>
      <p className="mt-0.5 text-sm text-zinc-500">
        {fach} · {r.minuten} Minuten{r.start_at ? " · läuft schon" : ""}
      </p>
      <div className="mt-3 flex gap-2">
        <button className="knopf flex-1" onClick={() => router.push(`/lernen/simulation?runde=${r.id}`)}>
          Mitschreiben
        </button>
        <button className="knopf-2" onClick={() => setWeg((w) => [...w, r.id])}>
          Später
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Lern-Timer (Pomodoro)

type TimerZustand = { id: string | null; start: number; minuten: number; pause: number; fach: string; kursId: string | null; phase: "lernen" | "pause"; runde: number };
const SCHLUESSEL = "lerntimer";

function lesen(): TimerZustand | null {
  try {
    return JSON.parse(localStorage.getItem(SCHLUESSEL) ?? "null");
  } catch {
    return null;
  }
}
function schreiben(z: TimerZustand | null) {
  try {
    if (z) localStorage.setItem(SCHLUESSEL, JSON.stringify(z));
    else localStorage.removeItem(SCHLUESSEL);
  } catch {}
  window.dispatchEvent(new Event(SCHLUESSEL));
}

function useTimer() {
  const [z, setZ] = useState<TimerZustand | null>(null);
  useEffect(() => {
    const neu = () => setZ(lesen());
    neu();
    window.addEventListener(SCHLUESSEL, neu);
    window.addEventListener("storage", neu);
    return () => (window.removeEventListener(SCHLUESSEL, neu), window.removeEventListener("storage", neu));
  }, []);
  return z;
}

function ton() {
  try {
    const ctx = new AudioContext();
    [0, 0.25, 0.5].forEach((t, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = i === 2 ? 880 : 660;
      g.gain.setValueAtTime(0.15, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.22);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.23);
    });
    navigator.vibrate?.([200, 100, 200]);
  } catch {}
}

export async function timerStarten(fach: string, kursId: string | null, minuten: number, pause: number, runde = 1) {
  const z: TimerZustand = { id: null, start: Date.now(), minuten, pause, fach, kursId, phase: "lernen", runde };
  schreiben(z);
  const { id } = await import("@/app/lernen/timer/actions").then((m) => m.timerStart(kursId, fach, minuten)).catch(() => ({ id: null }));
  const jetzt = lesen();
  if (jetzt && jetzt.start === z.start) schreiben({ ...jetzt, id });
}

/** Laufender Timer als kleine Pille unten links, auf jeder Seite */
export function LernTimer() {
  const z = useTimer();
  const [jetzt, setJetzt] = useState(() => Date.now());
  const [offen, setOffen] = useState(false);
  const [xp, setXp] = useState<number | null>(null);
  useEffect(() => {
    if (!z) return;
    const id = setInterval(() => setJetzt(Date.now()), 1000);
    return () => clearInterval(id);
  }, [z]);
  const dauer = z ? (z.phase === "lernen" ? z.minuten : z.pause) * 60_000 : 0;
  const rest = z ? Math.max(0, Math.ceil((z.start + dauer - jetzt) / 1000)) : 0;

  // Phase vorbei
  useEffect(() => {
    if (!z || rest > 0) return;
    ton();
    if (z.phase === "lernen") {
      const lang = z.runde % 4 === 0; // nach 4 Runden längere Pause
      schreiben({ ...z, phase: "pause", start: Date.now(), pause: lang ? Math.max(z.pause, 15) : z.pause });
      if (z.id) import("@/app/lernen/timer/actions").then((m) => m.timerEnde(z.id!, true)).then((r) => r.xp && (setXp(r.xp), setTimeout(() => setXp(null), 6000))).catch(() => {});
      setOffen(true);
    } else {
      schreiben({ ...z, phase: "pause", start: Date.now() - dauer, id: null });
      setOffen(true);
    }
  }, [z, rest, dauer]);

  if (!z) return null;
  const pauseVorbei = z.phase === "pause" && rest === 0;
  const fortschritt = dauer ? 1 - rest / (dauer / 1000) : 0;
  const zeit = `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, "0")}`;
  const beenden = () => {
    if (z.id && z.phase === "lernen") import("@/app/lernen/timer/actions").then((m) => m.timerEnde(z.id!, false)).catch(() => {});
    schreiben(null);
    setOffen(false);
  };
  return (
    <div className="fixed bottom-24 left-4 z-40 flex flex-col items-start gap-2 sm:bottom-6 lg:left-64 print:hidden">
      {offen && (
        <div className="karte-rein w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-zinc-200 bg-white p-4 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
          {z.phase === "lernen" ? (
            <>
              <p className="font-semibold">🍅 Runde {z.runde}: {z.fach || "Lernen"}</p>
              <p className="mt-0.5 text-sm text-zinc-500">Noch {zeit} konzentriert, dann {z.pause} Minuten Pause. Die anderen sehen, dass du lernst.</p>
            </>
          ) : pauseVorbei ? (
            <>
              <p className="font-semibold">☕ Pause vorbei</p>
              <p className="mt-0.5 text-sm text-zinc-500">Bereit für Runde {z.runde + 1}?</p>
            </>
          ) : (
            <>
              <p className="font-semibold">☕ Pause, noch {zeit}</p>
              <p className="mt-0.5 text-sm text-zinc-500">Runde {z.runde} geschafft{xp ? `, +${xp} XP` : ""}! Steh kurz auf, trink was.</p>
            </>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {z.phase === "pause" && (
              <button className="knopf flex-1" onClick={() => (timerStarten(z.fach, z.kursId, z.minuten, z.pause, z.runde + 1), setOffen(false))}>
                ▶ Nächste Runde
              </button>
            )}
            <button className="knopf-2" onClick={beenden}>
              {z.phase === "lernen" ? "Abbrechen" : "Fertig für jetzt"}
            </button>
            <button className="knopf-2" onClick={() => setOffen(false)}>
              Zu
            </button>
          </div>
        </div>
      )}
      <button
        onClick={() => setOffen((o) => !o)}
        className={`relative flex items-center gap-2 overflow-hidden rounded-full px-3.5 py-2 text-sm font-semibold tabular-nums shadow-lg ring-1 ${
          z.phase === "lernen" ? "bg-white text-zinc-800 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-zinc-700" : "bg-emerald-600 text-white ring-emerald-600"
        } ${pauseVorbei ? "duell-ping" : ""}`}
      >
        <span className="absolute inset-y-0 left-0 bg-red-500/15" style={{ width: `${fortschritt * 100}%` }} aria-hidden />
        <span className="relative">{z.phase === "lernen" ? "🍅" : "☕"}</span>
        <span className="relative">{pauseVorbei ? "Weiter?" : zeit}</span>
        {xp && <span className="relative text-emerald-500">+{xp} XP</span>}
      </button>
    </div>
  );
}

/** Knopf + Fenster zum Starten des Lern-Timers */
export function TimerKnopf({ faecher }: { faecher: { id: string; name: string }[] }) {
  const z = useTimer();
  const [offen, setOffen] = useState(false);
  const [fach, setFach] = useState(faecher[0]?.id ?? "");
  const [minuten, setMinuten] = useState(25);
  const [pause, setPause] = useState(5);
  if (z) return null;
  return (
    <>
      <button className="knopf-2" onClick={() => setOffen(true)}>
        🍅 Lern-Timer
      </button>
      {offen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-6" onClick={() => setOffen(false)}>
          <div className="blatt-rein flex w-full max-w-md flex-col gap-4 rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl dark:bg-zinc-900" onClick={(e) => e.stopPropagation()}>
            <div>
              <p className="text-lg font-semibold">🍅 Lern-Timer</p>
              <p className="text-sm text-zinc-500">Konzentriert lernen, dann kurz Pause. Pro geschaffter Runde gibt es 1 XP pro Minute, und die anderen sehen, dass du gerade lernst.</p>
            </div>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-xs text-zinc-500">Fach</span>
              <select value={fach} onChange={(e) => setFach(e.target.value)} className="eingabe">
                {faecher.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
                <option value="">Sonstiges</option>
              </select>
            </label>
            <div className="flex flex-col gap-1 text-sm">
              <span className="text-xs text-zinc-500">Lernzeit</span>
              <div className="flex flex-wrap gap-2">
                {[25, 45, 50, 90].map((m) => (
                  <button key={m} className={`chip !px-3 !py-1.5 !text-sm ${minuten === m ? "!bg-accent-600 !text-white" : ""}`} onClick={() => setMinuten(m)}>
                    {m} min
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1 text-sm">
              <span className="text-xs text-zinc-500">Pause</span>
              <div className="flex flex-wrap gap-2">
                {[5, 10, 15].map((m) => (
                  <button key={m} className={`chip !px-3 !py-1.5 !text-sm ${pause === m ? "!bg-accent-600 !text-white" : ""}`} onClick={() => setPause(m)}>
                    {m} min
                  </button>
                ))}
              </div>
              <span className="text-xs text-zinc-400">Nach 4 Runden gibt es automatisch eine längere Pause (15 min).</span>
            </div>
            <button
              className="knopf !py-3"
              onClick={() => {
                timerStarten(faecher.find((f) => f.id === fach)?.name ?? "", fach || null, minuten, pause);
                setOffen(false);
              }}
            >
              ▶ Los geht&apos;s
            </button>
          </div>
        </div>
      )}
    </>
  );
}

type Sitzung = { user_id: string; fach: string | null; start: string; minuten: number };

/** „Fynn lernt gerade VWL (noch 12 min)“ – live */
export function PartnerLernt({ personen, ichId }: { personen: { id: string; name: string }[]; ichId: string }) {
  const [liste, setListe] = useState<Sitzung[]>([]);
  const [jetzt, setJetzt] = useState(() => Date.now());
  useEffect(() => {
    let aktiv = true;
    const sb = browserClient();
    const holen = async () => {
      const { data } = await sb.from("lernsessions").select("user_id, fach, start, minuten").eq("status", "laeuft").neq("user_id", ichId).gte("start", new Date(Date.now() - 3 * 3600_000).toISOString());
      if (aktiv) setListe((data ?? []) as Sitzung[]);
    };
    holen();
    const kanal = sb.channel("lernt-gerade").on("postgres_changes", { event: "*", schema: "public", table: "lernsessions" }, holen).subscribe();
    const id = setInterval(() => setJetzt(Date.now()), 30_000);
    return () => {
      aktiv = false;
      clearInterval(id);
      sb.removeChannel(kanal);
    };
  }, [ichId]);
  const laufend = liste.filter((s) => Date.parse(s.start) + s.minuten * 60_000 > jetzt);
  if (!laufend.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {laufend.map((s) => {
        const rest = Math.max(1, Math.ceil((Date.parse(s.start) + s.minuten * 60_000 - jetzt) / 60_000));
        return (
          <span key={s.user_id} className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1.5 text-sm text-red-800 ring-1 ring-red-200 dark:bg-red-500/10 dark:text-red-200 dark:ring-red-500/30">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
            </span>
            🍅 {personen.find((p) => p.id === s.user_id)?.name ?? "Jemand"} lernt gerade{s.fach ? ` ${s.fach}` : ""} (noch {rest} min)
          </span>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- Fokus-Modus

/** Vollbild ohne Navigation: nur Frage/Karte und Timer. Esc oder Knopf beendet ihn. */
export function FokusKnopf() {
  const [an, setAn] = useState(false);
  const z = useTimer();
  useEffect(() => {
    document.documentElement.classList.toggle("fokus-modus", an);
    if (!an) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("[data-blatt-offen]") && setAn(false);
    const vollbildWeg = () => !document.fullscreenElement && setAn(false);
    window.addEventListener("keydown", esc);
    document.addEventListener("fullscreenchange", vollbildWeg);
    return () => {
      window.removeEventListener("keydown", esc);
      document.removeEventListener("fullscreenchange", vollbildWeg);
      document.documentElement.classList.remove("fokus-modus");
    };
  }, [an]);
  return (
    <>
      <button
        className={`chip !px-3 !py-1 ${an ? "!bg-zinc-900 !text-white dark:!bg-white dark:!text-zinc-900" : ""}`}
        onClick={() => {
          if (!an) document.documentElement.requestFullscreen?.().catch(() => {});
          else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
          setAn(!an);
        }}
      >
        {an ? "✕ Fokus beenden" : "🎯 Fokus-Modus"}
      </button>
      {an && !z && (
        <button className="chip !px-3 !py-1" onClick={() => timerStarten("", null, 25, 5)}>
          🍅 25 min starten
        </button>
      )}
    </>
  );
}
