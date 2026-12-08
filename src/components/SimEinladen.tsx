"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { rundeAnlegen } from "@/app/lernen/simulation/actions";

/** Gemeinsame Simulation anlegen und ins Wartezimmer wechseln */
export function SimEinladen({ kursId, anzahl, minuten, nr }: { kursId: string; anzahl: number; minuten: number; nr?: number }) {
  const router = useRouter();
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState("");
  return (
    <>
      <button
        className="chip !bg-violet-100 !px-3 !py-1.5 !text-violet-800 dark:!bg-violet-500/20 dark:!text-violet-200"
        disabled={laedt}
        onClick={async () => {
          setLaedt(true);
          const r = await rundeAnlegen(kursId, anzahl, minuten, nr).catch(() => ({ fehler: "Hat nicht geklappt" }));
          if ("id" in r && r.id) router.push(`/lernen/simulation?runde=${r.id}`);
          else (setFehler(("fehler" in r && r.fehler) || "Hat nicht geklappt"), setLaedt(false));
        }}
      >
        {laedt ? "Lege an …" : "👥 Gemeinsam schreiben"}
      </button>
      {fehler && <span className="text-red-600">{fehler}</span>}
    </>
  );
}
