"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { browserClient } from "@/lib/supabase/browser";

type Runde = { id: string; von: string; start_at: string | null; minuten: number; created_at: string; courses: { name: string } | null };

/** Einladung zur gemeinsamen Prüfungs-Simulation (unten rechts, auf jeder Seite) */
export function SimEinladung() {
  const pfad = usePathname() ?? "";
  const router = useRouter();
  const [runden, setRunden] = useState<Runde[]>([]);
  const [ich, setIch] = useState<string | null>(null);
  const [weg, setWeg] = useState<string[]>([]);
  useEffect(() => {
    let aktiv = true;
    const sb = browserClient();
    sb.auth.getUser().then(({ data }) => aktiv && setIch(data.user?.id ?? null));
    const holen = async () => {
      const seit = new Date(Date.now() - 30 * 60_000).toISOString();
      const { data } = await sb.from("sim_runden").select("id, von, start_at, minuten, created_at, courses(name)").gte("created_at", seit).order("created_at", { ascending: false }).limit(5);
      if (aktiv) setRunden((data ?? []) as unknown as Runde[]);
    };
    holen();
    const kanal = sb.channel("sim-einladung").on("postgres_changes", { event: "*", schema: "public", table: "sim_runden" }, holen).subscribe();
    return () => {
      aktiv = false;
      sb.removeChannel(kanal);
    };
  }, []);
  const r = runden.find(
    (x) => x.von !== ich && ich && !weg.includes(x.id) && !pfad.startsWith("/lernen/simulation") && (!x.start_at || Date.parse(x.start_at) + x.minuten * 60_000 > Date.now()),
  );
  if (!r) return null;
  const fach = (r.courses?.name ?? "").replace(/\s*[\[(].*$/, "");
  return (
    <div className="karte-rein fixed right-4 bottom-24 z-40 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-violet-200 bg-white p-4 shadow-xl sm:bottom-6 dark:border-violet-500/40 dark:bg-zinc-900 print:hidden">
      <p className="duell-ping text-base font-semibold">📝 Gemeinsame Prüfungs-Simulation!</p>
      <p className="mt-0.5 text-sm text-zinc-500">
        {fach} · {r.minuten} Minuten{r.start_at ? " · läuft schon" : ""}
      </p>
      <div className="mt-3 flex gap-2">
        <button className="knopf flex-1" onClick={() => router.push(`/lernen/simulation?runde=${r.id}`)}>
          Mitschreiben
        </button>
        <button className="knopf-2" onClick={() => setWeg((w) => [...w, r.id])}>
          Später
        </button>
      </div>
    </div>
  );
}
