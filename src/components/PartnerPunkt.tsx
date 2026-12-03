"use client";
import { useEffect, useState } from "react";
import { partnerStand, type PartnerInfo } from "@/app/duell/actions";

// Ein Abruf pro Thema, für alle Karten dieses Themas wiederverwendet
const cache = new Map<string, Promise<Record<string, PartnerInfo[]>>>();
function laden(themaId: string) {
  if (!cache.has(themaId)) cache.set(themaId, partnerStand(themaId).catch(() => ({})));
  return cache.get(themaId)!;
}

const FARBE: Record<string, string> = { richtig: "bg-emerald-500", teilweise: "bg-amber-400", falsch: "bg-red-500" };
const TEXT: Record<string, string> = { richtig: "wusste es", teilweise: "wusste es teilweise", falsch: "wusste es nicht" };

/** Kleiner Punkt an der Frage: Weiß Fynn das? (grün/gelb/rot = zuletzt gewusst/teilweise/nicht, grau = noch nie gehabt) */
export function PartnerPunkt({ themaId, art = "katalog", nr }: { themaId?: string; art?: string; nr?: number }) {
  const [daten, setDaten] = useState<Record<string, PartnerInfo[]> | null>(null);
  useEffect(() => {
    if (!themaId) return;
    let aktiv = true;
    laden(themaId).then((d) => aktiv && setDaten(d));
    return () => {
      aktiv = false;
    };
  }, [themaId]);
  if (!themaId || nr === undefined || !daten?._namen?.length) return null;
  const hier = daten[`${art}|${nr}`] ?? [];
  return (
    <span className="flex shrink-0 items-center gap-1">
      {daten._namen.map(({ name }) => {
        const x = hier.find((h) => h.name === name);
        const titel = x ? `${name} ${TEXT[x.bewertung] ?? ""} (zuletzt am ${new Date(x.am).toLocaleDateString("de-DE")})` : `${name} hatte diese Frage noch nie`;
        return (
          <span key={name} title={titel} aria-label={titel} className="inline-flex items-center gap-1 rounded-full bg-zinc-100 py-0.5 pr-1.5 pl-1 text-[11px] font-semibold text-zinc-500 dark:bg-zinc-800">
            <span className={`h-2 w-2 rounded-full ${x ? FARBE[x.bewertung] : "border border-zinc-400 bg-transparent"}`} />
            {name[0]}
          </span>
        );
      })}
    </span>
  );
}
