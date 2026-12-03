"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { NOTEN, abProzent, brauchePunkte, noteAusPunkten, noteText, notenFarbe } from "@/lib/noten";
import { notenrechnerSpeichern, type NotenEinstellung } from "@/app/lernen/noten/actions";

export type FachZeile = {
  name: string;
  farbe: string;
  kursId: string;
  klausur: string | null;
  maxBekannt: number | null;
  bonusInfo: string | null;
  bestehenInfo: string | null;
  simulationen: { note: number; prozent: number; am: string }[];
  einstellung: NotenEinstellung;
};

export function NotenRechner({ faecher }: { faecher: FachZeile[] }) {
  if (!faecher.length) return <p className="karte text-sm text-zinc-500">Noch keine Fächer mit Klausur gefunden.</p>;
  return (
    <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
      {faecher.map((f) => (
        <FachKarte key={f.name} f={f} />
      ))}
    </div>
  );
}

function FachKarte({ f }: { f: FachZeile }) {
  const e = f.einstellung;
  const [max, setMax] = useState(e.max ?? f.maxBekannt ?? 100);
  const [bonus, setBonus] = useState(e.bonus ?? 0);
  const [ziel, setZiel] = useState(e.ziel ?? 2.0);
  const [punkte, setPunkte] = useState<number | "">("");
  const [gespeichert, setGespeichert] = useState(false);
  const erst = useRef(true);
  const unbekannt = !f.maxBekannt && e.max === undefined;

  // automatisch speichern (kurz verzögert)
  useEffect(() => {
    if (erst.current) return void (erst.current = false);
    const id = setTimeout(() => notenrechnerSpeichern(f.name, { max, bonus, ziel }).then((r) => r.ok && (setGespeichert(true), setTimeout(() => setGespeichert(false), 1500))), 600);
    return () => clearTimeout(id);
  }, [max, bonus, ziel, f.name]);

  const brauche = brauchePunkte({ note: ziel, max, bonus });
  const prozent = Math.round((brauche / max) * 1000) / 10;
  const bestehen = brauchePunkte({ note: 4.0, max, bonus });
  const prognose = f.simulationen.length ? f.simulationen.slice(0, 3).reduce((a, s) => a + s.prozent, 0) / Math.min(3, f.simulationen.length) : null;
  const tage = f.klausur ? Math.max(0, Math.ceil((Date.parse(f.klausur) - Date.now()) / 86_400_000)) : null;
  const zahl = (v: string, min: number, mx: number) => Math.min(mx, Math.max(min, Number(v.replace(",", ".")) || 0));

  return (
    <section className="karte flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex min-w-0 items-center gap-2 font-semibold">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: f.farbe }} aria-hidden />
          <span className="truncate">{f.name}</span>
        </h2>
        <span className="shrink-0 text-xs text-zinc-500">
          {gespeichert ? "✓ gespeichert" : tage !== null ? `Klausur in ${tage} ${tage === 1 ? "Tag" : "Tagen"}` : ""}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-zinc-500">Max. Punkte{unbekannt ? " (?)" : ""}</span>
          <input type="number" inputMode="decimal" min={1} max={500} value={max} onChange={(ev) => setMax(zahl(ev.target.value, 1, 500))} className="eingabe !px-2 tabular-nums" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-zinc-500">Bonuspunkte</span>
          <input type="number" inputMode="decimal" min={0} max={100} step={0.5} value={bonus} onChange={(ev) => setBonus(zahl(ev.target.value, 0, 100))} className="eingabe !px-2 tabular-nums" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-zinc-500">Wunschnote</span>
          <select value={ziel} onChange={(ev) => setZiel(Number(ev.target.value))} className="eingabe !px-2 tabular-nums">
            {NOTEN.map((n) => (
              <option key={n} value={n}>
                {noteText(n)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {(unbekannt || f.bonusInfo) && (
        <p className="-mt-1 text-xs text-zinc-400 dark:text-zinc-500">
          {unbekannt ? "Punktzahl der Klausur ist unbekannt, deshalb rechnet es in Prozent (100). " : ""}
          {f.bonusInfo ? `Laut Kursinfos: ${f.bonusInfo}.` : ""}
        </p>
      )}

      <div className="rounded-2xl bg-accent-50 p-4 text-center dark:bg-accent-500/10">
        <p className="text-sm text-zinc-600 dark:text-zinc-300">Für eine {noteText(ziel)} brauchst du</p>
        <p className="text-3xl font-bold tabular-nums">
          {String(brauche).replace(".", ",")} <span className="text-base font-medium text-zinc-500">von {max} Punkten</span>
        </p>
        <p className="text-sm text-zinc-500">
          {prozent.toLocaleString("de-DE")} %{bonus ? ` · Bonus schon eingerechnet` : ""} · Bestehen ab {String(bestehen).replace(".", ",")} Punkten
        </p>
      </div>

      <details className="group text-sm">
        <summary className="cursor-pointer text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">Alle Noten auf einen Blick</summary>
        <div className="mt-2 grid grid-cols-5 gap-1 text-center text-xs">
          {NOTEN.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setZiel(n)}
              className={`rounded-lg p-1.5 ring-1 ${n === ziel ? "bg-accent-600 text-white ring-accent-600" : "ring-zinc-200 hover:bg-zinc-50 dark:ring-zinc-700 dark:hover:bg-zinc-800"}`}
            >
              <div className="font-semibold">{noteText(n)}</div>
              <div className="tabular-nums opacity-80">{String(brauchePunkte({ note: n, max, bonus })).replace(".", ",")} P.</div>
            </button>
          ))}
        </div>
        <p className="mt-1 text-xs text-zinc-400">Punkte in der Klausur (ab {abProzent(4.0)} % = 4,0).</p>
      </details>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-zinc-500">Ich schätze, ich hätte</span>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          max={max}
          step={0.5}
          value={punkte}
          placeholder="?"
          onChange={(ev) => setPunkte(ev.target.value === "" ? "" : zahl(ev.target.value, 0, max))}
          className="eingabe !w-20 !py-1.5"
        />
        <span className="text-zinc-500">Punkte →</span>
        {punkte !== "" && <b className={`text-lg ${notenFarbe(noteAusPunkten({ punkte, max, bonus }))}`}>{noteText(noteAusPunkten({ punkte, max, bonus }))}</b>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 text-sm dark:border-zinc-800">
        {prognose !== null ? (
          <span>
            Prognose aus deinen Simulationen:{" "}
            <b className={notenFarbe(noteAusPunkten({ punkte: (prognose / 100) * max, max, bonus }))}>{noteText(noteAusPunkten({ punkte: (prognose / 100) * max, max, bonus }))}</b>{" "}
            <span className="text-zinc-500">({Math.round(prognose)} %)</span>
          </span>
        ) : (
          <span className="text-zinc-500">Noch keine Simulation geschrieben.</span>
        )}
        <Link href={`/lernen/simulation?kurs=${f.kursId}`} className="knopf-2 !py-1.5">
          📝 Simulation schreiben
        </Link>
      </div>
    </section>
  );
}
