"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { boxDrehen, type BoxStatus } from "@/app/duell/boxActions";
import { RAD } from "@/lib/sammeln";

const N = RAD.length;
const W = 360 / N;

/** Tagesbox als Glücksrad: einmal am Tag, nach dem Tagesziel */
export function Gluecksrad({ start }: { start: BoxStatus }) {
  const router = useRouter();
  const [st, setSt] = useState(start);
  const [dreh, setDreh] = useState(st.gewinn ? 360 - (st.gewinn.feld * W + W / 2) : 0);
  const [laeuft, setLaeuft] = useState(false);
  const [text, setText] = useState<string | null>(st.gewinn?.text ?? null);
  const [fehler, setFehler] = useState<string | null>(null);
  const bereit = !st.offen && st.fragen >= st.ziel;

  const los = async () => {
    if (!bereit || laeuft) return;
    setLaeuft(true);
    setFehler(null);
    const r = await boxDrehen().catch(() => ({ ok: false, fehler: "Hat nicht geklappt." }) as Awaited<ReturnType<typeof boxDrehen>>);
    if (!r.ok || r.feld === undefined) {
      setFehler(r.fehler ?? "Hat nicht geklappt.");
      setLaeuft(false);
      return;
    }
    const ziel = 360 * 6 + (360 - (r.feld * W + W / 2)) + (Math.random() - 0.5) * (W * 0.6);
    setDreh((d) => d - (d % 360) + ziel);
    setTimeout(() => {
      setText(r.text ?? "");
      setSt((s) => ({ ...s, offen: true }));
      setLaeuft(false);
      try {
        sessionStorage.removeItem("spiel-stand-v1");
      } catch {}
      router.refresh();
    }, 4300);
  };

  const pfad = (i: number) => {
    const a0 = ((i * W - 90) * Math.PI) / 180;
    const a1 = (((i + 1) * W - 90) * Math.PI) / 180;
    return `M50 50 L${50 + 48 * Math.cos(a0)} ${50 + 48 * Math.sin(a0)} A48 48 0 0 1 ${50 + 48 * Math.cos(a1)} ${50 + 48 * Math.sin(a1)}Z`;
  };

  return (
    <div className="karte flex flex-col items-center gap-3 text-center">
      <div className="flex w-full items-center justify-between">
        <h2 className="abschnitt">🎁 Tagesbox</h2>
        <span className="chip !text-[11px]">
          {Math.min(st.fragen, st.ziel)}/{st.ziel} Fragen
        </span>
      </div>
      <div className="relative h-48 w-48">
        <span className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 text-2xl drop-shadow" aria-hidden>
          🔻
        </span>
        <svg
          viewBox="0 0 100 100"
          className={`h-full w-full drop-shadow-md ${!bereit && !st.offen ? "opacity-50 grayscale" : ""}`}
          style={{ transform: `rotate(${dreh}deg)`, transition: laeuft ? "transform 4.2s cubic-bezier(0.15, 0.85, 0.2, 1)" : "none" }}
        >
          {RAD.map((f, i) => {
            const m = ((i * W + W / 2 - 90) * Math.PI) / 180;
            return (
              <g key={f.id}>
                <path d={pfad(i)} fill={f.farbe} stroke="white" strokeWidth="0.8" />
                <g transform={`translate(${50 + 32 * Math.cos(m)} ${50 + 32 * Math.sin(m)}) rotate(${i * W + W / 2})`}>
                  <text textAnchor="middle" fontSize="9" y="-1">
                    {f.emoji}
                  </text>
                  <text textAnchor="middle" fontSize="5.5" y="6" fontWeight="700" fill="#1f2937">
                    {f.label}
                  </text>
                </g>
              </g>
            );
          })}
          <circle cx="50" cy="50" r="7" fill="white" stroke="#e5e7eb" />
        </svg>
      </div>
      {text ? (
        <p className="text-sm">
          Heute gewonnen: <b>{text}</b>
          <span className="block text-xs text-zinc-500">Morgen gibt&apos;s die nächste Box.</span>
        </p>
      ) : bereit ? (
        <button className="knopf duell-ping" disabled={laeuft} onClick={los}>
          {laeuft ? "Dreht …" : "🎰 Drehen!"}
        </button>
      ) : (
        <p className="text-xs text-zinc-500">Schaff dein Tagesziel ({st.ziel} Fragen), dann darfst du einmal drehen: Münzen, Joker oder ein seltener Skin.</p>
      )}
      {fehler && <p className="text-xs text-red-600">{fehler}</p>}
    </div>
  );
}
