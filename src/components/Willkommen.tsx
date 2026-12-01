"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TOUR } from "@/lib/hilfe";
import { hilfeGesehen } from "@/app/hilfe/actions";

/** Tour-Fenster: Schritt für Schritt durch die App. */
function Fenster({ zu }: { zu: () => void }) {
  const [i, setI] = useState(0);
  const s = TOUR[i];
  const letzter = i === TOUR.length - 1;
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape") zu();
      if (e.key === "ArrowRight") setI((x) => Math.min(x + 1, TOUR.length - 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(x - 1, 0));
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, [zu]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/40 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="tour-titel" data-blatt-offen>
      <div className="karte karte-rein flex w-full max-w-md flex-col gap-4 !p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-500">
            {i + 1} / {TOUR.length}
          </span>
          <button onClick={zu} className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100" aria-label="Schließen">
            ✕
          </button>
        </div>
        <div key={i} className="blatt-rein flex flex-col gap-2">
          <span className="text-4xl" aria-hidden>{s.emoji}</span>
          <h2 id="tour-titel" className="text-xl font-semibold tracking-tight">{s.titel}</h2>
          <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{s.text}</p>
          {s.link && (
            <Link href={s.link.href} onClick={zu} className="self-start text-sm font-medium text-accent-600 hover:underline dark:text-accent-400">
              {s.link.label} →
            </Link>
          )}
        </div>
        <div className="flex justify-center gap-1.5" aria-hidden>
          {TOUR.map((_, n) => (
            <button key={n} onClick={() => setI(n)} tabIndex={-1} className={`h-1.5 rounded-full transition-all ${n === i ? "w-5 bg-accent-500" : "w-1.5 bg-zinc-300 dark:bg-zinc-700"}`} />
          ))}
        </div>
        <div className="flex items-center justify-between gap-2">
          {i > 0 ? (
            <button onClick={() => setI(i - 1)} className="knopf-2">Zurück</button>
          ) : (
            <button onClick={zu} className="text-sm text-zinc-500 underline">Überspringen</button>
          )}
          <button onClick={() => (letzter ? zu() : setI(i + 1))} className="knopf">
            {letzter ? "Los geht's" : "Weiter"}
          </button>
        </div>
        <p className="text-center text-xs text-zinc-400">Diese Tour findest du jederzeit wieder unter „Hilfe“.</p>
      </div>
    </div>
  );
}

/** Beim ersten Öffnen automatisch zeigen; danach in der Datenbank als gesehen merken (gilt auf allen Geräten). */
export function Willkommen({ zeigen }: { zeigen: boolean }) {
  const [offen, setOffen] = useState(zeigen);
  if (!offen) return null;
  return (
    <Fenster
      zu={() => {
        setOffen(false);
        hilfeGesehen().catch(() => null);
      }}
    />
  );
}

/** Knopf auf der Hilfe-Seite: Tour nochmal ansehen (/hilfe?tour=1 öffnet sie direkt) */
export function WillkommenOeffnen({ sofort = false }: { sofort?: boolean }) {
  const [offen, setOffen] = useState(sofort);
  return (
    <>
      <button onClick={() => setOffen(true)} className="knopf">Tour nochmal ansehen</button>
      {offen && <Fenster zu={() => setOffen(false)} />}
    </>
  );
}
