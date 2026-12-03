"use client";
import { useState } from "react";
import { stupsen } from "@/app/duell/spielActions";
import { STUPSER } from "@/lib/spiel";

/** Knopf „Anstupsen“ mit kleiner Auswahl an Nachrichten */
export function Stupsen({ an, name }: { an: string; name: string }) {
  const [offen, setOffen] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const senden = async (art: string) => {
    setOffen(false);
    const r = await stupsen(an, art).catch(() => ({ ok: false, fehler: "Hat nicht geklappt" }));
    setInfo(r.ok ? `✓ ${name} angestupst` : (r.fehler ?? "Hat nicht geklappt"));
    setTimeout(() => setInfo(null), 3500);
  };
  return (
    <span className="relative inline-flex items-center gap-2">
      <button className="knopf-2 !py-1 !text-xs" onClick={() => setOffen((o) => !o)} aria-expanded={offen}>
        👋 {name} anstupsen
      </button>
      {info && <span className="text-xs text-zinc-500">{info}</span>}
      {offen && (
        <span className="karte-rein absolute top-full left-0 z-30 mt-1 flex w-60 flex-col rounded-xl border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
          {Object.entries(STUPSER).map(([art, s]) => (
            <button key={art} onClick={() => senden(art)} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
              <span>{s.emoji}</span>
              {s.text}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}
