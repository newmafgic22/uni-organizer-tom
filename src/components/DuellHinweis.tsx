"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { beitreten, offeneDuelle, type OffenesDuell } from "@/app/duell/actions";
import { browserClient } from "@/lib/supabase/browser";

/** Zuletzt geladene Liste, bleibt beim Seitenwechsel erhalten */
let merk: { liste: OffenesDuell[]; zeit: number } = { liste: [], zeit: 0 };

/** Offene Duelle (Einladungen + Herausforderungen) – lädt beim Öffnen, bei Live-Änderungen und jede Minute neu */
export function useOffeneDuelle() {
  const [liste, setListe] = useState<OffenesDuell[]>(merk.liste);
  useEffect(() => {
    let aktiv = true;
    const holen = () =>
      offeneDuelle()
        .then((l) => {
          merk = { liste: l, zeit: Date.now() };
          if (aktiv) setListe(l);
        })
        .catch(() => {});
    // Beim Seitenwechsel nicht jedes Mal neu fragen: Live-Änderungen kommen sowieso sofort über den Kanal unten
    if (Date.now() - merk.zeit > 30_000) holen();
    const sb = browserClient();
    const kanal = sb.channel("duell-hinweis").on("postgres_changes", { event: "*", schema: "public", table: "duelle" }, holen).subscribe();
    const id = setInterval(holen, 60_000);
    const sichtbar = () => document.visibilityState === "visible" && holen();
    document.addEventListener("visibilitychange", sichtbar);
    return () => {
      aktiv = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", sichtbar);
      sb.removeChannel(kanal);
    };
  }, []);
  return liste;
}

/** Live-Einladung als auffälliger Hinweis unten rechts (auf jeder Seite) */
export function DuellEinladung({ liste }: { liste: OffenesDuell[] }) {
  const pfad = usePathname() ?? "";
  const router = useRouter();
  const [weg, setWeg] = useState<string[]>([]);
  const d = liste.find((x) => x.modus === "live" && x.neu && !weg.includes(x.id) && !pfad.startsWith(`/duell/${x.id}`));
  if (!d) return null;
  return (
    <div className="karte-rein fixed right-4 bottom-24 z-40 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-accent-200 bg-white p-4 shadow-xl sm:bottom-6 dark:border-accent-500/40 dark:bg-zinc-900 print:hidden">
      <p className="duell-ping text-base font-semibold">📺 {d.vonName} fordert dich live heraus!</p>
      <p className="mt-0.5 text-sm text-zinc-500">
        {d.titel} · {d.anzahl} Fragen
      </p>
      <div className="mt-3 flex gap-2">
        <button className="knopf flex-1" onClick={async () => (await beitreten(d.id), router.push(`/duell/${d.id}`))}>
          Annehmen
        </button>
        <button className="knopf-2" onClick={() => setWeg((w) => [...w, d.id])}>
          Später
        </button>
      </div>
    </div>
  );
}
