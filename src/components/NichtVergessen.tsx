import Link from "next/link";
import type { Erinnerung } from "@/lib/erinnerungen";
import { kurz, kursFarbeBekannt } from "@/lib/farben";
import { fmtTagKurz, fmtZeit } from "@/lib/zeit";

const wannText = (e: Erinnerung) => {
  const tag = e.inTagen === 0 ? "heute" : e.inTagen === 1 ? "morgen" : e.inTagen === 2 ? "übermorgen" : `${fmtTagKurz(e.tag)}`;
  if (e.ganztags) return tag;
  const uhr = fmtZeit(e.wann).replace(/^00:00$/, "24:00");
  return e.art === "frist" ? `${tag} bis ${uhr}` : `${tag} um ${uhr}`;
};

/** Startseite: Klausuren der nächsten 3 Tage und ILIAS-Fristen der nächsten 7 Tage. Ohne Einträge unsichtbar. */
export function NichtVergessen({ liste }: { liste: Erinnerung[] }) {
  if (!liste.length) return null;
  return (
    <section className="rounded-2xl border border-amber-300/70 bg-amber-50/70 px-4 py-3 dark:border-amber-500/30 dark:bg-amber-500/10">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-amber-900 dark:text-amber-200">Nicht vergessen</h2>
        <Link href="/kalender?ansicht=liste" className="text-xs font-medium text-amber-800 hover:underline dark:text-amber-300">
          Zum Kalender
        </Link>
      </div>
      <ul className="mt-1.5 flex flex-col gap-1 text-sm">
        {liste.slice(0, 6).map((e) => (
          <li key={e.id} className="grid grid-cols-[0.625rem_1fr_auto] items-baseline gap-2">
            <span className="h-2.5 w-2.5 translate-y-px rounded-full" style={{ background: kursFarbeBekannt(e.titel) ?? "#d97706" }} aria-hidden />
            <span className="min-w-0 break-words">
              <b className="font-semibold">{e.art === "klausur" ? "Klausur" : "Frist"}</b> {kurz(e.titel)}
              {e.ort && <span className="text-zinc-500 dark:text-zinc-400"> · {e.ort}</span>}
            </span>
            <span className={`text-xs tabular-nums ${e.inTagen <= 1 ? "font-semibold text-red-600 dark:text-red-400" : "text-zinc-600 dark:text-zinc-300"}`}>{wannText(e)}</span>
          </li>
        ))}
      </ul>
      {liste.length > 6 && <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">und {liste.length - 6} weitere im Kalender</p>}
    </section>
  );
}
