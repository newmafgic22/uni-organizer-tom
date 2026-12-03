"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { gesehen, offeneHinweise, pruefeErfolge, stupsen, type Hinweis, type MeinLevel } from "@/app/duell/spielActions";
import { browserClient } from "@/lib/supabase/browser";

const SPEICHER = "spiel-stand-v1";
export const THEME_SPEICHER = "uni-theme";

/** Gekauftes App-Theme setzen (und für den nächsten Seitenstart merken) */
export function themeSetzen(theme: string | null | undefined) {
  if (typeof document === "undefined") return;
  if (theme) document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
  try {
    if (theme) localStorage.setItem(THEME_SPEICHER, theme);
    else localStorage.removeItem(THEME_SPEICHER);
  } catch {}
}
const ABSTAND_MS = 2 * 60_000;

function lesen(): { zeit: number; level: MeinLevel | null } | null {
  try {
    return JSON.parse(sessionStorage.getItem(SPEICHER) ?? "null");
  } catch {
    return null;
  }
}

/**
 * Prüft beim Öffnen einer Seite (höchstens alle 2 Minuten), ob neue Abzeichen-Stufen, Level, Challenges oder Boss-Herzen dazu kamen,
 * und hört live auf Stupser. Liefert das eigene Level für die Navigation.
 */
export function useSpielHinweise() {
  const [hinweise, setHinweise] = useState<Hinweis[]>([]);
  const [level, setLevel] = useState<MeinLevel | null>(null);
  const gezeigt = useRef(new Set<string>());

  useEffect(() => {
    let aktiv = true;
    const neu = (l: Hinweis[]) => {
      const frisch = l.filter((h) => !gezeigt.current.has(h.id));
      if (!aktiv || !frisch.length) return;
      frisch.forEach((h) => gezeigt.current.add(h.id));
      setHinweise((alt) => [...alt, ...frisch].slice(-4));
      gesehen(frisch.map((h) => h.id)).catch(() => {});
    };
    const pruefen = (immer = false) => {
      const s = lesen();
      if (s?.level) setLevel(s.level);
      if (!immer && s && Date.now() - s.zeit < ABSTAND_MS) {
        offeneHinweise().then(neu).catch(() => {});
        return;
      }
      pruefeErfolge()
        .then((r) => {
          neu(r.hinweise);
          if (r.level && aktiv) setLevel(r.level);
          if (r.level) themeSetzen(r.level.theme);
          try {
            sessionStorage.setItem(SPEICHER, JSON.stringify({ zeit: Date.now(), level: r.level }));
          } catch {}
        })
        .catch(() => {});
    };
    pruefen();
    const sb = browserClient();
    const kanal = sb
      .channel("spiel-hinweise")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "spiel_ereignisse" }, () => offeneHinweise().then(neu).catch(() => {}))
      .subscribe();
    const id = setInterval(() => document.visibilityState === "visible" && pruefen(), ABSTAND_MS + 5000);
    const sichtbar = () => document.visibilityState === "visible" && pruefen();
    document.addEventListener("visibilitychange", sichtbar);
    return () => {
      aktiv = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", sichtbar);
      sb.removeChannel(kanal);
    };
  }, []);

  return { hinweise, level, weg: (id: string) => setHinweise((l) => l.filter((h) => h.id !== id)) };
}

/** Kleine Einblendungen unten rechts (kein Pop-up, verschwinden von selbst) */
export function ErfolgHinweise({ hinweise, weg }: { hinweise: Hinweis[]; weg: (id: string) => void }) {
  if (!hinweise.length) return null;
  return (
    <div className="pointer-events-none fixed right-4 bottom-24 z-50 flex w-[min(20rem,calc(100vw-2rem))] flex-col gap-2 sm:bottom-6 print:hidden" aria-live="polite">
      {hinweise.map((h) => (
        <EinHinweis key={h.id} h={h} weg={() => weg(h.id)} />
      ))}
    </div>
  );
}

function EinHinweis({ h, weg }: { h: Hinweis; weg: () => void }) {
  const stupser = h.art === "stupser";
  const [zurueck, setZurueck] = useState(false);
  useEffect(() => {
    const t = setTimeout(weg, stupser ? 20_000 : 8_000);
    return () => clearTimeout(t);
  }, [stupser]); // eslint-disable-line react-hooks/exhaustive-deps
  const farbe =
    h.art === "boss" || h.art === "pokal"
      ? "border-amber-300 dark:border-amber-500/40"
      : h.art === "level"
        ? "border-violet-300 dark:border-violet-500/40"
        : stupser
          ? "border-accent-300 dark:border-accent-500/40"
          : "border-emerald-300 dark:border-emerald-500/40";
  return (
    <div className={`hinweis-rein pointer-events-auto flex items-start gap-3 rounded-2xl border bg-white/95 p-3 shadow-lg backdrop-blur dark:bg-zinc-900/95 ${farbe}`}>
      <span className="text-2xl leading-none">{h.emoji}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-snug">{stupser ? `${h.vonName ?? "Jemand"} stupst dich an: ${h.titel}` : h.titel}</p>
        {h.text && <p className="mt-0.5 text-xs text-zinc-500">{h.text}</p>}
        {stupser && (
          <div className="mt-2 flex gap-2">
            <Link href="/duell" className="knopf !px-2.5 !py-1 !text-xs" onClick={weg}>
              Zum Duell
            </Link>
            <button
              className="knopf-2 !px-2.5 !py-1 !text-xs"
              disabled={zurueck}
              onClick={async () => {
                setZurueck(true);
                await stupsen(h.user_id, "lernen").catch(() => {});
                weg();
              }}
            >
              👋 Zurückstupsen
            </button>
          </div>
        )}
      </div>
      <button onClick={weg} className="-mt-1 -mr-1 rounded-lg px-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200" aria-label="Schließen">
        ×
      </button>
    </div>
  );
}
