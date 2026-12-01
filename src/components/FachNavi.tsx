import Link from "next/link";
import { type Fach, type Station, nachbarn, stationLink, stationTitel } from "@/lib/gliederung";
import { kurz, kursFarbe } from "@/lib/farben";

/** Brotkrumen: Lernen › Fach › Kapitel */
export function Brotkrumen({ fach, kapitel }: { fach: Fach; kapitel?: number | null }) {
  const k = kapitel ? fach.kapitel[kapitel - 1] : undefined;
  return (
    <nav className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-medium text-zinc-500" aria-label="Pfad">
      <Link href="/lernen" className="hover:text-zinc-900 dark:hover:text-zinc-100">Lernen</Link>
      <span aria-hidden>›</span>
      <Link href={`/lernen/fach/${fach.id}`} className="flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: kursFarbe(fach.name) }} aria-hidden />
        {kurz(fach.name)}
      </Link>
      {k && (
        <>
          <span aria-hidden>›</span>
          <Link href={`/lernen/fach/${fach.id}/${kapitel}`} className="hover:text-zinc-900 dark:hover:text-zinc-100">
            Kapitel {kapitel}: {k.titel}
          </Link>
        </>
      )}
    </nav>
  );
}

/** Zurück / Weiter in der Lesereihenfolge des Fachs */
export function WeiterZurueck({ fach, ist }: { fach: Fach; ist: (s: Station) => boolean }) {
  const { zurueck, weiter } = nachbarn(fach, ist);
  if (!zurueck && !weiter) return null;
  const knopf = (s: Station, richtung: "zurueck" | "weiter") => (
    <Link
      href={stationLink(fach, s)}
      className={`karte karte-link flex min-w-0 flex-1 flex-col gap-0.5 !py-3 ${richtung === "weiter" ? "items-end text-right" : ""}`}
    >
      <span className="text-xs font-medium text-zinc-500">{richtung === "weiter" ? "Weiter →" : "← Zurück"}</span>
      <span className="w-full truncate text-sm font-semibold">{stationTitel(fach, s)}</span>
    </Link>
  );
  return (
    <nav className="flex gap-3 print:hidden" aria-label="Weiterblättern">
      {zurueck ? knopf(zurueck, "zurueck") : <span className="flex-1" />}
      {weiter ? knopf(weiter, "weiter") : <span className="flex-1" />}
    </nav>
  );
}
