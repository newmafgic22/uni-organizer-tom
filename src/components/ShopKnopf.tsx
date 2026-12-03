"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { kaufen } from "@/app/shop/actions";

/** Kaufen-Knopf (mit Fach-Auswahl bei Boss-Items) */
export function ShopKnopf({ id, preis, frei, ziele, text }: { id: string; preis: number; frei: number; ziele?: { id: string; name: string }[]; text?: string }) {
  const router = useRouter();
  const [ziel, setZiel] = useState(ziele?.[0]?.id ?? "");
  const [info, setInfo] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  const zuWenig = frei < preis;
  const los = () =>
    starten(async () => {
      setInfo(null);
      const r = await kaufen(id, ziele ? ziel : undefined).catch(() => ({ ok: false, fehler: "Hat nicht geklappt." }));
      setInfo(r.ok ? { ok: true, text: "✓ Gekauft!" } : { ok: false, text: r.fehler ?? "Hat nicht geklappt." });
      if (r.ok) {
        try {
          sessionStorage.removeItem("spiel-stand-v1");
        } catch {}
        router.refresh();
      }
    });
  return (
    <div className="flex flex-col gap-1.5">
      {ziele && ziele.length > 1 && (
        <select className="eingabe !py-1.5 text-sm" value={ziel} onChange={(e) => setZiel(e.target.value)}>
          {ziele.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
      )}
      <button className="knopf w-full" disabled={laeuft || zuWenig || (!!ziele && !ziel)} onClick={los} title={zuWenig ? `Dir fehlen ${preis - frei} Münzen` : undefined}>
        {laeuft ? "…" : (text ?? "Kaufen")} · {preis} 🪙
      </button>
      {info && <span className={`text-xs ${info.ok ? "text-emerald-600" : "text-red-600"}`}>{info.text}</span>}
    </div>
  );
}
