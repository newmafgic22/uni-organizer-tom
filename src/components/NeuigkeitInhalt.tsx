import Link from "next/link";
import { fmtDatum, type Neuigkeit } from "@/lib/neuigkeiten";

/** Ein Update-Eintrag: Datum, Titel, kurze Punkte (im Fenster und auf /neuigkeiten) */
export function NeuigkeitInhalt({ n, onLink }: { n: Neuigkeit; onLink?: () => void }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium text-zinc-500">{fmtDatum(n.datum)}</p>
      <h3 className="text-lg font-semibold tracking-tight">{n.titel}</h3>
      <ul className="flex flex-col gap-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
        {n.punkte.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      {n.link && (
        <Link href={n.link.href} onClick={onLink} className="self-start text-sm font-medium text-accent-600 hover:underline dark:text-accent-400">
          {n.link.label} →
        </Link>
      )}
    </div>
  );
}
