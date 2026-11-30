import Link from "next/link";
import type { Status } from "@/lib/wiederholen";
import { Ring } from "@/components/Ring";
import { dauer } from "@/lib/fortschritt";

/** Karte für die Startseite: Tagesziel, Serie und wie viele Fragen heute dran sind. */
export function WiederholenKarte({ status, heute, ziel, serie, lernzeit }: { status: Status[]; heute: number; ziel: number; serie: number; lernzeit: number }) {
  const faellig = status.filter((s) => s.faellig).length;
  const neu = status.filter((s) => s.neu).length;
  if (!status.length) return null;
  const p = Math.min(100, Math.round((heute / Math.max(ziel, 1)) * 100));
  const geschafft = heute >= ziel;
  return (
    <section className="karte flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <h2 className="abschnitt">Heute</h2>
        {serie > 0 && (
          <span className="chip !bg-orange-100 !text-orange-700 dark:!bg-orange-500/15 dark:!text-orange-300" title={`${serie} Tage in Folge Tagesziel geschafft`}>
            🔥 {serie} {serie === 1 ? "Tag" : "Tage"} Serie
          </span>
        )}
      </div>
      <div className="mt-3 flex items-center gap-4">
        <Ring wert={p} farbe={geschafft ? "#10b981" : "var(--color-accent-500)"} groesse={76} dicke={8}>
          <span className="text-base">{geschafft ? "✓" : heute}</span>
        </Ring>
        <div className="min-w-0 text-sm">
          <p className="font-semibold">{geschafft ? "Tagesziel geschafft! 🎉" : `${heute} von ${ziel} Fragen`}</p>
          <p className="text-zinc-500">
            {faellig} {faellig === 1 ? "Frage" : "Fragen"} fällig{lernzeit >= 60 ? ` · ${dauer(lernzeit)} gelernt` : ""}
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2 sm:mt-auto sm:pt-4">
        {faellig > 0 && (
          <Link href="/lernen/wiederholen" className="knopf flex-1">
            Jetzt wiederholen
          </Link>
        )}
        {neu > 0 && (
          <Link href="/lernen/wiederholen?neu=1" className={`${faellig > 0 ? "knopf-2" : "knopf"} flex-1`}>
            Neue lernen
          </Link>
        )}
      </div>
    </section>
  );
}
