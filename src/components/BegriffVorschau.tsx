"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { kursFarbe } from "@/lib/farben";

// Vorschau-Karte für Fachbegriffe (wie die Wikipedia-Popups):
// PC: Maus drüber zeigt die Karte, Klick öffnet die Begriffsseite.
// iPad/iPhone: einmal tippen zeigt die Karte, nochmal tippen (oder auf die Karte tippen) öffnet die Seite.

type Daten = { slug: string; begriff: string; synonyme: string[]; kurzHtml: string; faecher: string[] };
type Offen = { slug: string; el: HTMLElement; daten: Daten | null; fehler?: boolean };

const BREITE = 340;
const cache = new Map<string, Promise<Daten | null>>();

function holen(slug: string) {
  if (!cache.has(slug))
    cache.set(
      slug,
      fetch(`/api/glossar/${encodeURIComponent(slug)}`)
        .then((r) => (r.ok ? (r.json() as Promise<Daten>) : null))
        .catch(() => {
          cache.delete(slug);
          return null;
        }),
    );
  return cache.get(slug)!;
}

export function BegriffVorschau() {
  const router = useRouter();
  const [offen, setOffen] = useState<Offen | null>(null);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number }>({ left: 0 });
  const offenRef = useRef<Offen | null>(null);
  const zeiger = useRef<string>("mouse");
  const zeigTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const zuTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const karte = useRef<HTMLDivElement | null>(null);

  const setzen = (o: Offen | null) => {
    offenRef.current = o;
    setOffen(o);
  };

  const schliessen = useCallback(() => {
    if (zeigTimer.current) clearTimeout(zeigTimer.current);
    if (zuTimer.current) clearTimeout(zuTimer.current);
    setzen(null);
  }, []);

  const oeffnen = useCallback((el: HTMLElement) => {
    const slug = el.dataset.begriff;
    if (!slug) return;
    if (zuTimer.current) clearTimeout(zuTimer.current);
    const r = el.getBoundingClientRect();
    const w = Math.min(BREITE, window.innerWidth - 24);
    const left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), window.innerWidth - w - 12);
    // unter dem Wort, wenn dort Platz ist, sonst darüber
    setPos(window.innerHeight - r.bottom > 230 || r.top < 230 ? { left, top: r.bottom + 8 } : { left, bottom: window.innerHeight - r.top + 8 });
    const o: Offen = { slug, el, daten: null };
    setzen(o);
    holen(slug).then((d) => {
      if (offenRef.current?.el === el) setzen({ ...o, daten: d, fehler: !d });
    });
  }, []);

  useEffect(() => {
    const begriff = (t: EventTarget | null) => (t instanceof Element ? (t.closest("a.begriff[data-begriff]") as HTMLElement | null) : null);
    const imKarte = (t: EventTarget | null) => t instanceof Node && !!karte.current?.contains(t);

    const runter = (e: PointerEvent) => {
      zeiger.current = e.pointerType;
    };
    const drueber = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = begriff(e.target);
      if (el) {
        if (zuTimer.current) clearTimeout(zuTimer.current);
        if (offenRef.current?.el === el) return;
        if (zeigTimer.current) clearTimeout(zeigTimer.current);
        holen(el.dataset.begriff!); // schon mal laden
        zeigTimer.current = setTimeout(() => oeffnen(el), offenRef.current ? 120 : 350);
      } else if (imKarte(e.target)) {
        if (zuTimer.current) clearTimeout(zuTimer.current);
      }
    };
    const weg = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!begriff(e.target) && !imKarte(e.target)) return;
      if (begriff(e.relatedTarget) === offenRef.current?.el || imKarte(e.relatedTarget)) return;
      if (zeigTimer.current) clearTimeout(zeigTimer.current);
      if (zuTimer.current) clearTimeout(zuTimer.current);
      zuTimer.current = setTimeout(() => setzen(null), 250);
    };
    const klick = (e: MouseEvent) => {
      const el = begriff(e.target);
      if (el && zeiger.current !== "mouse") {
        // erstes Tippen: nur Vorschau; zweites Tippen auf dasselbe Wort öffnet die Seite (normaler Link)
        if (offenRef.current?.el !== el) {
          e.preventDefault();
          e.stopPropagation();
          oeffnen(el);
        } else schliessen();
        return;
      }
      if (el) {
        schliessen();
        return;
      }
      if (!imKarte(e.target) && offenRef.current) schliessen();
    };
    const taste = (e: KeyboardEvent) => e.key === "Escape" && schliessen();
    const scroll = () => offenRef.current && schliessen();

    document.addEventListener("pointerdown", runter, true);
    document.addEventListener("pointerover", drueber);
    document.addEventListener("pointerout", weg);
    document.addEventListener("click", klick, true);
    document.addEventListener("keydown", taste);
    window.addEventListener("scroll", scroll, { passive: true, capture: true });
    window.addEventListener("resize", scroll);
    return () => {
      document.removeEventListener("pointerdown", runter, true);
      document.removeEventListener("pointerover", drueber);
      document.removeEventListener("pointerout", weg);
      document.removeEventListener("click", klick, true);
      document.removeEventListener("keydown", taste);
      window.removeEventListener("scroll", scroll, { capture: true });
      window.removeEventListener("resize", scroll);
    };
  }, [oeffnen, schliessen]);

  if (!offen) return null;
  const d = offen.daten;
  const seite = `/lernen/glossar/${offen.slug}`;
  return (
    <div
      ref={karte}
      role="dialog"
      aria-label={d?.begriff ?? "Begriff"}
      data-vorlesen-aus
      style={{ ...pos, width: Math.min(BREITE, typeof window === "undefined" ? BREITE : window.innerWidth - 24) }}
      onClick={() => {
        schliessen();
        router.push(seite);
      }}
      className="begriff-karte fixed z-50 cursor-pointer rounded-2xl border border-zinc-200 bg-white p-4 text-left shadow-xl ring-1 ring-black/5 dark:border-zinc-700 dark:bg-zinc-900 dark:ring-white/5 print:hidden"
    >
      {!d && !offen.fehler && (
        <div className="flex flex-col gap-2" aria-busy>
          <span className="h-4 w-1/2 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
          <span className="h-3 w-full animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
          <span className="h-3 w-4/5 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
        </div>
      )}
      {offen.fehler && <p className="text-sm text-zinc-500">Vorschau gerade nicht verfügbar. Tippen öffnet die Begriffsseite.</p>}
      {d && (
        <>
          <p className="text-[0.95rem] font-semibold leading-snug">{d.begriff}</p>
          {d.synonyme.length > 0 && <p className="mt-0.5 text-xs text-zinc-500">auch: {d.synonyme.slice(0, 4).join(", ")}</p>}
          <p className="mt-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300" dangerouslySetInnerHTML={{ __html: d.kurzHtml }} />
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {d.faecher.map((f) => (
              <span key={f} className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-[0.7rem] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: kursFarbe(f) }} aria-hidden />
                {f}
              </span>
            ))}
            <span className="ml-auto text-xs font-semibold text-accent-600 dark:text-accent-400">Ganze Erklärung →</span>
          </div>
        </>
      )}
    </div>
  );
}
