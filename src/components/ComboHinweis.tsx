"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { AntwortErgebnis } from "@/app/lernen/actions";
import { SELTENHEIT, SAMMEL_FAECHER } from "@/lib/sammeln";

/** Combo-Anzeige (unten links) und Fund-Einblendung beim Lernen; hört auf "spiel-antwort" aus der Abfrage */
export function ComboHinweis() {
  const [combo, setCombo] = useState({ n: 0, multi: 1, bonus: 0, key: 0 });
  const [fund, setFund] = useState<AntwortErgebnis["fund"]>(null);

  useEffect(() => {
    let weg: ReturnType<typeof setTimeout> | undefined;
    const h = (e: Event) => {
      const r = (e as CustomEvent<AntwortErgebnis>).detail;
      if (typeof r?.combo === "number") setCombo((c) => ({ n: r.combo!, multi: r.multi ?? 1, bonus: r.bonus ?? 0, key: c.key + 1 }));
      if (r?.fund) {
        setFund(r.fund);
        clearTimeout(weg);
        weg = setTimeout(() => setFund(null), 7000);
      }
    };
    window.addEventListener("spiel-antwort", h);
    return () => (window.removeEventListener("spiel-antwort", h), clearTimeout(weg));
  }, []);

  const s = fund ? SELTENHEIT[fund.seltenheit] : null;
  return (
    <>
      {combo.n >= 3 && (
        <div className="pointer-events-none fixed bottom-24 left-4 z-40 sm:bottom-6 lg:left-64">
          <div
            key={combo.key}
            className={`combo-pop flex items-center gap-2 rounded-2xl px-3.5 py-2 font-black text-white shadow-lg ${combo.multi >= 2 ? "bg-gradient-to-r from-fuchsia-600 to-orange-500" : combo.multi > 1 ? "bg-gradient-to-r from-orange-500 to-amber-400" : "bg-zinc-800/90 dark:bg-zinc-700/90"}`}
          >
            <span className="text-xl">⚡</span>
            <span className="tabular-nums">{combo.n}er Combo</span>
            {combo.multi > 1 ? (
              <span className="rounded-lg bg-white/25 px-1.5 text-sm">×{String(combo.multi).replace(".", ",")} XP</span>
            ) : (
              <span className="text-xs font-semibold opacity-80">noch {10 - combo.n} bis ×1,5</span>
            )}
          </div>
        </div>
      )}
      {fund && s && (
        <div className="hinweis-rein fixed right-4 bottom-24 z-50 w-72 sm:bottom-6">
          <Link
            href="/duell/album"
            className={`fund-glanz karte flex items-center gap-3 !p-3 ring-2 ${s.ring}`}
            style={{ ["--glanz" as string]: s.farbe }}
            onClick={() => setFund(null)}
          >
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl text-4xl" style={{ background: `${s.farbe}22` }}>
              {fund.emoji}
            </span>
            <span className="min-w-0 text-sm">
              <span className="block text-[11px] font-bold uppercase tracking-wide" style={{ color: s.farbe }}>
                {s.name} gefunden! {SAMMEL_FAECHER.find((f) => f.key === fund.fach)?.emoji}
              </span>
              <b className="block truncate">{fund.name}</b>
              <span className="block text-xs text-zinc-500">{fund.doppelt ? `Hast du schon: +${fund.muenzen} 🪙` : "Neu im Sammelalbum!"}</span>
            </span>
          </Link>
        </div>
      )}
    </>
  );
}
