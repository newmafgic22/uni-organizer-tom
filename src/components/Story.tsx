"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { Folie } from "@/lib/rueckblick";

/** Story im Instagram-/Wrapped-Stil: antippen = weiter, links antippen = zurück, läuft alle 5 s von selbst */
export function Story({ folien, zurueck }: { folien: Folie[]; zurueck: string }) {
  const [i, setI] = useState(0);
  const [pause, setPause] = useState(false);
  const f = folien[i];
  useEffect(() => {
    if (pause || i >= folien.length - 1) return;
    const t = setTimeout(() => setI((x) => Math.min(folien.length - 1, x + 1)), 5000);
    return () => clearTimeout(t);
  }, [i, pause, folien.length]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") setI((x) => Math.min(folien.length - 1, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [folien.length]);

  return (
    <div
      className={`relative mx-auto flex aspect-[9/14] w-full max-w-sm cursor-pointer flex-col overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-white shadow-2xl select-none ${f.farbe}`}
      onPointerDown={() => setPause(true)}
      onPointerUp={(e) => {
        setPause(false);
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        if (e.clientX - r.left < r.width / 3) setI((x) => Math.max(0, x - 1));
        else setI((x) => Math.min(folien.length - 1, x + 1));
      }}
    >
      <div className="flex gap-1">
        {folien.map((_, j) => (
          <span key={j} className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
            <span className="block h-full bg-white" style={{ width: j < i ? "100%" : j === i ? "100%" : "0%", transition: j === i && !pause ? "width 5s linear" : "none" }} />
          </span>
        ))}
      </div>
      <div key={i} className="rueckblick-rein flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <span className="text-7xl drop-shadow">{f.emoji}</span>
        <p className="text-lg font-medium opacity-90">{f.oben}</p>
        <p className="text-4xl font-black leading-tight tracking-tight sm:text-5xl">{f.gross}</p>
        <p className="max-w-64 text-base opacity-90">{f.unten}</p>
      </div>
      {i === folien.length - 1 && (
        <Link href={zurueck} className="mx-auto rounded-full bg-white/90 px-5 py-2 text-sm font-semibold text-zinc-900" onPointerUp={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
          Zurück zum Duell
        </Link>
      )}
    </div>
  );
}
