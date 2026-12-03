"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { anordnen } from "@/lib/mindmapLayout";
import type { Knoten } from "@/lib/mindmap";

const FARBEN = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#0ea5e9", "#a855f7", "#14b8a6", "#f97316"];
const B = 196; // Breite eines Knotens
const H = 26;

function alleIds(k: Knoten, tiefe: number, ab: number, out: string[] = []) {
  if (tiefe >= ab && k.kinder.length) out.push(k.id);
  k.kinder.forEach((c) => alleIds(c, tiefe + 1, ab, out));
  return out;
}

const kuerzen = (t: string, n = 27) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

/** Mindmap als aufklappbarer Baum (SVG). Klick = auf-/zuklappen, ↗ = zur Stelle in der Zusammenfassung. */
export function Mindmap({ wurzel }: { wurzel: Knoten }) {
  const [zu, setZu] = useState(() => new Set(alleIds(wurzel, 0, 2)));
  const { plaetze, breite, hoehe } = useMemo(() => anordnen(wurzel, zu), [wurzel, zu]);
  const rand = 12;
  const umschalten = (id: string) =>
    setZu((z) => {
      const n = new Set(z);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2 text-sm print:hidden">
        <button className="chip !px-3 !py-1" onClick={() => setZu(new Set(alleIds(wurzel, 0, 1)))}>
          Nur Kapitel
        </button>
        <button className="chip !px-3 !py-1" onClick={() => setZu(new Set(alleIds(wurzel, 0, 2)))}>
          Mit Themen
        </button>
        <button className="chip !px-3 !py-1" onClick={() => setZu(new Set(alleIds(wurzel, 0, 3)))}>
          Mit Abschnitten
        </button>
        <button className="chip !px-3 !py-1" onClick={() => setZu(new Set())}>
          Alles aufklappen
        </button>
      </div>
      <div className="karte overflow-auto !p-0">
        <svg width={breite + B + rand * 2} height={hoehe + rand * 2} className="block min-w-full" role="img" aria-label={`Mindmap ${wurzel.titel}`}>
          <g transform={`translate(${rand},${rand + H / 2})`}>
            {plaetze.map((p) =>
              p.eltern ? (
                <path
                  key={`l-${p.k.id}`}
                  d={`M${p.eltern.x + B},${p.eltern.y} C${p.eltern.x + B + 20},${p.eltern.y} ${p.x - 20},${p.y} ${p.x},${p.y}`}
                  fill="none"
                  stroke={FARBEN[p.ast % FARBEN.length]}
                  strokeOpacity={0.55}
                  strokeWidth={Math.max(1.2, 3.2 - p.tiefe * 0.6)}
                />
              ) : null,
            )}
            {plaetze.map((p) => {
              const farbe = p.tiefe === 0 ? "#4f46e5" : FARBEN[p.ast % FARBEN.length];
              const hatKinder = p.k.kinder.length > 0;
              return (
                <g key={p.k.id} transform={`translate(${p.x},${p.y - H / 2})`}>
                  <title>{p.k.titel}</title>
                  <rect
                    width={B}
                    height={H}
                    rx={p.tiefe < 2 ? 13 : 8}
                    fill={p.tiefe === 0 ? farbe : p.tiefe === 1 ? `${farbe}26` : "var(--mm-hg, #fff)"}
                    stroke={farbe}
                    strokeOpacity={p.tiefe < 2 ? 1 : 0.5}
                    className={`${hatKinder ? "cursor-pointer" : ""} [--mm-hg:#fff] dark:[--mm-hg:#18181b]`}
                    onClick={() => hatKinder && umschalten(p.k.id)}
                  />
                  <text
                    x={10}
                    y={H / 2 + 4}
                    fontSize={p.tiefe === 0 ? 13 : 12}
                    fontWeight={p.tiefe < 2 ? 600 : 400}
                    className={`pointer-events-none select-none ${p.tiefe === 0 ? "fill-white" : "fill-zinc-800 dark:fill-zinc-100"}`}
                  >
                    {kuerzen(p.k.titel, p.k.link ? 25 : 28)}
                  </text>
                  {hatKinder && (
                    <g transform={`translate(${B},${H / 2})`} className="cursor-pointer" onClick={() => umschalten(p.k.id)}>
                      <circle r={8} fill={p.offen ? "var(--mm-hg, #fff)" : farbe} stroke={farbe} className="[--mm-hg:#fff] dark:[--mm-hg:#18181b]" />
                      <text y={3.5} textAnchor="middle" fontSize={p.offen ? 11 : 8.5} fontWeight={700} className={p.offen ? "" : "fill-white"} fill={p.offen ? farbe : undefined}>
                        {p.offen ? "−" : p.versteckt > 99 ? "99" : p.versteckt}
                      </text>
                    </g>
                  )}
                  {p.k.link && p.tiefe > 0 && (
                    <a href={p.k.link}>
                      <text x={B - 18} y={H / 2 + 4} fontSize={12} className="fill-zinc-400 hover:fill-accent-600">
                        ↗
                      </text>
                    </a>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <p className="text-xs text-zinc-400 print:hidden">
        Tipp: Auf einen Knoten tippen klappt ihn auf oder zu, ↗ springt zur Stelle in der Zusammenfassung. Zum <Link href={wurzel.link ?? "/lernen"} className="underline">Fach</Link>.
      </p>
    </div>
  );
}
