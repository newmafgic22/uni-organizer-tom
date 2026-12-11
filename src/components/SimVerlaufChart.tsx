"use client";
import { useState } from "react";
import Link from "next/link";
import { noteText } from "@/lib/noten";

export type ChartReihe = { id: string; name: string; hell: string; dunkel: string; punkte: { id: string; am: string; note: number; prozent: number }[] };

const B = 600;
const H = 200;
const L = 34;
const R = 12;
const O = 12;
const U = 24;
const NOTEN_ACHSE = [1, 2, 3, 4, 5];

const datum = (iso: string) => new Date(iso).toLocaleDateString("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit" });

/** Fortschritt der Prognose-Noten über die Zeit: 1,0 oben, 5,0 unten, gestrichelt die Bestehensgrenze 4,0.
 *  Jeder Punkt ist ein Versuch (Klick öffnet ihn). Eine Linie je Person. */
export function SimVerlaufChart({ reihen, titel }: { reihen: ChartReihe[]; titel: string }) {
  const [aktiv, setAktiv] = useState<{ r: number; p: number } | null>(null);
  const alle = reihen.flatMap((r) => r.punkte.map((p) => Date.parse(p.am)));
  if (!alle.length) return null;
  const t0 = Math.min(...alle);
  const t1 = Math.max(...alle);
  const x = (iso: string) => (t1 === t0 ? (L + B - R) / 2 : L + ((Date.parse(iso) - t0) / (t1 - t0)) * (B - L - R));
  const y = (note: number) => O + ((Math.min(5, Math.max(1, note)) - 1) / 4) * (H - O - U);
  const a = aktiv ? { reihe: reihen[aktiv.r], punkt: reihen[aktiv.r].punkte[aktiv.p] } : null;

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold">{titel}</span>
        {reihen.length > 1 && (
          <span className="flex flex-wrap gap-3 text-xs text-zinc-500">
            {reihen.map((r) => (
              <span key={r.id} className="flex items-center gap-1.5" style={{ ["--c" as string]: r.hell, ["--cd" as string]: r.dunkel }}>
                <span className="inline-block h-2 w-4 rounded-full bg-[var(--c)] dark:bg-[var(--cd)]" />
                {r.name}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      <div className="relative" onPointerLeave={() => setAktiv(null)}>
        <svg viewBox={`0 0 ${B} ${H}`} className="w-full overflow-visible" role="img" aria-label={`${titel}: Prognose-Noten der Simulationen über die Zeit`}>
          {NOTEN_ACHSE.map((n) => (
            <g key={n}>
              <line x1={L} x2={B - R} y1={y(n)} y2={y(n)} className="stroke-zinc-200 dark:stroke-zinc-800" strokeWidth={1} strokeDasharray={n === 4 ? "4 4" : undefined} />
              <text x={L - 6} y={y(n) + 4} textAnchor="end" className="fill-zinc-400 text-[11px] tabular-nums">
                {noteText(n)}
              </text>
            </g>
          ))}
          <text x={B - R} y={y(4) - 5} textAnchor="end" className="fill-zinc-400 text-[10px]">
            bestanden bis 4,0
          </text>
          <text x={L} y={H - 6} className="fill-zinc-400 text-[11px]">
            {datum(new Date(t0).toISOString())}
          </text>
          {t1 !== t0 && (
            <text x={B - R} y={H - 6} textAnchor="end" className="fill-zinc-400 text-[11px]">
              {datum(new Date(t1).toISOString())}
            </text>
          )}
          {reihen.map((r, ri) => (
            <g key={r.id} style={{ ["--c" as string]: r.hell, ["--cd" as string]: r.dunkel }} className="text-[var(--c)] dark:text-[var(--cd)]">
              {r.punkte.length > 1 && (
                <polyline points={r.punkte.map((p) => `${x(p.am)},${y(p.note)}`).join(" ")} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              )}
              {r.punkte.map((p, pi) => (
                <circle
                  key={p.id}
                  cx={x(p.am)}
                  cy={y(p.note)}
                  r={aktiv?.r === ri && aktiv.p === pi ? 6 : 4.5}
                  fill="currentColor"
                  className="stroke-white dark:stroke-zinc-900"
                  strokeWidth={2}
                />
              ))}
            </g>
          ))}
          {/* Trefferflächen größer als die Punkte */}
          {reihen.map((r, ri) =>
            r.punkte.map((p, pi) => (
              <circle
                key={`h-${p.id}`}
                cx={x(p.am)}
                cy={y(p.note)}
                r={13}
                fill="transparent"
                tabIndex={0}
                aria-label={`${r.name}, ${datum(p.am)}: Note ${noteText(p.note)}, ${p.prozent} Prozent`}
                onPointerEnter={() => setAktiv({ r: ri, p: pi })}
                onFocus={() => setAktiv({ r: ri, p: pi })}
              />
            )),
          )}
        </svg>
        {a && (
          <Link
            href={`/lernen/simulation/verlauf/${a.punkt.id}`}
            className="absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 text-xs shadow-md ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-700"
            style={{ left: `${(x(a.punkt.am) / B) * 100}%`, top: `${(y(a.punkt.note) / H) * 100 - 4}%` }}
          >
            <b className="text-sm tabular-nums">Note {noteText(a.punkt.note)}</b>
            <span className="block text-zinc-500">
              {a.reihe.name} · {datum(a.punkt.am)} · {a.punkt.prozent} %
            </span>
            <span className="block text-accent-600 dark:text-accent-400">Versuch öffnen</span>
          </Link>
        )}
      </div>
    </figure>
  );
}
