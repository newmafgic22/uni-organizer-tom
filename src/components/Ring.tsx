import type { ReactNode } from "react";

/** Fortschrittsring (z. B. Lernstand eines Kurses) */
export function Ring({ wert, farbe, groesse = 84, dicke = 9, children }: { wert: number; farbe: string; groesse?: number; dicke?: number; children?: ReactNode }) {
  const r = (groesse - dicke) / 2;
  const u = 2 * Math.PI * r;
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: groesse, height: groesse }}>
      <svg width={groesse} height={groesse} className="-rotate-90" aria-hidden>
        <circle cx={groesse / 2} cy={groesse / 2} r={r} fill="none" strokeWidth={dicke} className="stroke-zinc-200 dark:stroke-zinc-800" />
        <circle
          cx={groesse / 2}
          cy={groesse / 2}
          r={r}
          fill="none"
          stroke={farbe}
          strokeWidth={dicke}
          strokeLinecap="round"
          strokeDasharray={u}
          strokeDashoffset={u * (1 - Math.min(Math.max(wert, 0), 100) / 100)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className="absolute text-center font-semibold tabular-nums" style={{ fontSize: groesse / 4.2 }}>
        {children ?? `${wert} %`}
      </span>
    </span>
  );
}

