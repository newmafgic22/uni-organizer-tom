"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Neuigkeit } from "@/lib/neuigkeiten";
import { neuigkeitenGesehen } from "@/app/neuigkeiten/actions";
import { NeuigkeitInhalt } from "./NeuigkeitInhalt";

/** „Was ist neu“-Fenster: einmal pro Person nach einem Update, danach unter /neuigkeiten */
export function Neuigkeiten({ eintraege }: { eintraege: Neuigkeit[] }) {
  const [offen, setOffen] = useState(eintraege.length > 0);
  useEffect(() => {
    if (!offen) return;
    const taste = (e: KeyboardEvent) => e.key === "Escape" && zu();
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });
  if (!offen) return null;
  function zu() {
    setOffen(false);
    neuigkeitenGesehen().catch(() => null);
  }
  const zeigen = eintraege.slice(0, 3);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/40 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="neu-titel" data-blatt-offen>
      <div className="karte karte-rein flex max-h-[85vh] w-full max-w-md flex-col gap-4 !p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 id="neu-titel" className="flex items-center gap-2 text-sm font-semibold text-accent-600 dark:text-accent-400">
            <span aria-hidden>✨</span> Was ist neu
          </h2>
          <button onClick={zu} className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100" aria-label="Schließen">
            ✕
          </button>
        </div>
        <div className="-mx-1 flex flex-col gap-5 overflow-y-auto px-1">
          {zeigen.map((n) => (
            <NeuigkeitInhalt key={n.id} n={n} onLink={zu} />
          ))}
          {eintraege.length > zeigen.length && <p className="text-sm text-zinc-500">… und {eintraege.length - zeigen.length} ältere Updates.</p>}
        </div>
        <div className="flex items-center justify-between gap-2">
          <Link href="/neuigkeiten" onClick={zu} className="text-sm text-zinc-500 underline">Alle Updates</Link>
          <button onClick={zu} className="knopf">Alles klar</button>
        </div>
        <p className="text-center text-xs text-zinc-400">Findest du jederzeit wieder unter Hilfe → „Was ist neu“.</p>
      </div>
    </div>
  );
}
