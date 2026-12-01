"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { kursFarbe } from "@/lib/farben";
import { sucheBegriffe } from "@/lib/glossar";

type E = { slug: string; begriff: string; synonyme: string[]; kurz: string; kurzHtml: string; faecher: string[] };

const buchstabe = (s: string) => {
  const b = s
    .trim()
    .charAt(0)
    .toUpperCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  return /[A-Z]/.test(b) ? b : "#";
};

export function GlossarSuche({ eintraege, faecher, startFach, startFrage }: { eintraege: E[]; faecher: string[]; startFach: string | null; startFrage: string }) {
  const [frage, setFrage] = useState(startFrage);
  const [fach, setFach] = useState<string | null>(startFach);
  const feld = useRef<HTMLInputElement>(null);

  // Suche und Filter in der Adresse merken (Zurück-Taste landet wieder hier)
  useEffect(() => {
    const u = new URL(window.location.href);
    if (frage) u.searchParams.set("q", frage);
    else u.searchParams.delete("q");
    if (fach) u.searchParams.set("fach", fach);
    else u.searchParams.delete("fach");
    window.history.replaceState(window.history.state, "", u);
  }, [frage, fach]);

  // "/" springt ins Suchfeld (PC)
  useEffect(() => {
    const t = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        feld.current?.focus();
      }
    };
    document.addEventListener("keydown", t);
    return () => document.removeEventListener("keydown", t);
  }, []);

  const treffer = useMemo(() => sucheBegriffe(fach ? eintraege.filter((e) => e.faecher.includes(fach)) : eintraege, frage), [eintraege, fach, frage]);
  const gruppen = useMemo(() => {
    if (frage.trim()) return [["", treffer] as const];
    const m = new Map<string, E[]>();
    for (const e of treffer) {
      const b = buchstabe(e.begriff);
      if (!m.has(b)) m.set(b, []);
      m.get(b)!.push(e);
    }
    return [...m.entries()];
  }, [treffer, frage]);

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-2 z-10 flex flex-col gap-2 rounded-2xl border border-zinc-200 bg-white/90 p-2 shadow-sm backdrop-blur-xl sm:top-16 lg:top-3 dark:border-zinc-800 dark:bg-zinc-900/90">
        <label className="relative block">
          <span className="sr-only">Begriff suchen</span>
          <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden>
            <circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M13.5 13.5 17 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <input
            ref={feld}
            type="search"
            value={frage}
            onChange={(e) => setFrage(e.target.value)}
            placeholder={`${eintraege.length} Begriffe durchsuchen …`}
            className="eingabe !pl-9"
            autoComplete="off"
            enterKeyHint="search"
          />
        </label>
        {faecher.length > 1 && (
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {[null, ...faecher].map((f) => (
              <button
                key={f ?? "alle"}
                type="button"
                onClick={() => setFach(f)}
                aria-pressed={fach === f}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  fach === f
                    ? "border-accent-500 bg-accent-600 text-white dark:bg-accent-500"
                    : "border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                }`}
              >
                {f && <span className="h-2 w-2 rounded-full" style={{ background: kursFarbe(f) }} aria-hidden />}
                {f ?? "Alle Fächer"}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="text-xs text-zinc-500" aria-live="polite">
        {treffer.length === eintraege.length ? `${treffer.length} Begriffe` : `${treffer.length} von ${eintraege.length} Begriffen`}
      </p>

      {treffer.length === 0 && <p className="karte text-sm text-zinc-500">Nichts gefunden. Versuch es mit einem kürzeren Wort oder „Alle Fächer“.</p>}

      {gruppen.map(([b, liste]) => (
        <section key={b || "treffer"} className="flex flex-col gap-2">
          {b && <h2 className="abschnitt px-1">{b}</h2>}
          <ul className="grid gap-2 sm:grid-cols-2">
            {liste.map((e) => (
              <li key={e.slug}>
                <Link href={`/lernen/glossar/${e.slug}`} className="karte karte-link flex h-full flex-col gap-1.5 !p-4">
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-semibold leading-snug">{e.begriff}</span>
                    <span className="mt-1 flex shrink-0 gap-1" aria-label={e.faecher.join(", ")}>
                      {e.faecher.map((f) => (
                        <span key={f} title={f} className="h-2 w-2 rounded-full" style={{ background: kursFarbe(f) }} />
                      ))}
                    </span>
                  </span>
                  {e.synonyme.length > 0 && <span className="-mt-1 text-xs text-zinc-500">auch: {e.synonyme.slice(0, 3).join(", ")}</span>}
                  <span className="line-clamp-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400" dangerouslySetInnerHTML={{ __html: e.kurzHtml }} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
