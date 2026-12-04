"use client";
import { useState } from "react";
import { stupsen } from "@/app/duell/spielActions";
import { STUPSER } from "@/lib/spiel";

/** Knopf „Anstupsen“ mit kleiner Auswahl an Nachrichten */
export function Stupsen({ an, name, sticker = {}, text, oben }: { an: string; name: string; sticker?: Record<string, { emoji: string; text: string }>; text?: string; /** Auswahl nach oben aufklappen (z. B. am unteren Rand einer Karte) */ oben?: boolean }) {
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
        {text ?? `👋 ${name} anstupsen`}
      </button>
      {info && <span className="text-xs text-zinc-500">{info}</span>}
      {offen && (
        <span className={`karte-rein absolute z-30 flex w-64 max-w-[80vw] ${oben ? "bottom-full left-1/2 mb-1 max-h-72 -translate-x-1/2" : "top-full left-0 mt-1 max-h-96"} flex-col overflow-y-auto rounded-xl border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900`}>
          {Object.entries(STUPSER).map(([art, s]) => (
            <button key={art} onClick={() => senden(art)} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
              <span>{s.emoji}</span>
              {s.text}
            </button>
          ))}
          {Object.keys(sticker).length > 0 && <span className="px-2.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-zinc-400">Deine Sticker</span>}
          {Object.entries(sticker).map(([art, s]) => (
            <button key={art} onClick={() => senden(art)} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
              <span className="text-lg">{s.emoji}</span>
              {s.text}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}
