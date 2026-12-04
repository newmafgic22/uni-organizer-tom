"use client";
// Team-Expedition „Winterfeldzug Mannheim“: Karte (SVG aus src/lib/expeditionKarte.ts) mit laufenden Figuren,
// anklickbaren Etappen und Boss-Festungen, daneben der Lagebericht.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Punkt = [number, number];
export type ExpPerson = { id: string; name: string; farbe: string; schritte: number; heute: number };
export type ExpEtappe = { nr: number; name: string; bei: number; lohn: string; art: "muenzen" | "rahmen" | "banner" };
export type ExpBoss = { id: string; farbe: string; name: string; fach: string; datum: string; herzen: number; href: string | null; besiegt: boolean };

const zahl = (n: number) => n.toLocaleString("de-DE");
const lohnIcon = (art: string) => (art === "muenzen" ? "i-muenze" : art === "rahmen" ? "i-rahmen" : "i-banner");
const dunkel = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 < 160;
};

function punktAuf(weg: Punkt[], pos: number): Punkt {
  const p = Math.max(0, Math.min(weg.length - 1, pos));
  const i = Math.min(weg.length - 2, Math.floor(p));
  const t = p - i;
  return [weg[i][0] + (weg[i + 1][0] - weg[i][0]) * t, weg[i][1] + (weg[i + 1][1] - weg[i][1]) * t];
}

export function Expedition(p: {
  svg: string;
  breite: number;
  hoehe: number;
  weg: Punkt[];
  etappenPunkte: Punkt[];
  bossPunkte: Punkt[];
  position: number;
  schritte: number;
  ziel: number;
  erreicht: number;
  tageRest: number;
  vorbei: boolean;
  steilhang: string | null;
  personen: ExpPerson[];
  etappen: ExpEtappe[];
  bosse: ExpBoss[];
}) {
  const [pos, setPos] = useState(p.position);
  const [offen, setOffen] = useState<number | null>(null);
  const gestartet = useRef(false);

  // Figuren laufen von der zuletzt gesehenen Stelle zur aktuellen
  useEffect(() => {
    if (gestartet.current) return;
    gestartet.current = true;
    let von = Math.max(0, p.position - 1.5);
    try {
      const alt = Number(localStorage.getItem("expedition-pos"));
      if (Number.isFinite(alt) && alt >= 0 && alt < p.position) von = alt;
      localStorage.setItem("expedition-pos", String(p.position));
    } catch {}
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || von >= p.position) return;
    const dauer = Math.min(3500, 900 + (p.position - von) * 500);
    const t0 = performance.now();
    let raf = 0;
    const schritt = (t: number) => {
      const x = Math.min(1, (t - t0) / dauer);
      const weich = 1 - Math.pow(1 - x, 3);
      setPos(von + (p.position - von) * weich);
      if (x < 1) raf = requestAnimationFrame(schritt);
    };
    setPos(von);
    raf = requestAnimationFrame(schritt);
    return () => cancelAnimationFrame(raf);
  }, [p.position]);

  const [fx, fy] = punktAuf(p.weg, pos);
  const n = p.personen.length;
  const gewaehlt = offen !== null ? p.etappen[offen] : null;
  const status = (i: number) => (i < p.erreicht ? "erreicht" : i === p.erreicht ? `noch ${zahl(p.etappen[i].bei - p.schritte)} Schritte` : `ab ${zahl(p.etappen[i].bei)} Schritten`);
  const prozent = (pt: Punkt) => ({ left: `${(pt[0] / p.breite) * 100}%`, top: `${(pt[1] / p.hoehe) * 100}%` });

  return (
    <section className="exp-tafel grid overflow-hidden rounded-3xl border border-white/10 text-white lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="overflow-x-auto">
        <div className="relative min-w-[620px]">
          <div dangerouslySetInnerHTML={{ __html: p.svg }} />
          <svg viewBox={`0 0 ${p.breite} ${p.hoehe}`} className="absolute inset-0 h-full w-full">
            {/* Boss-Festungen: führen zur Boss-Seite */}
            {p.bosse.map((b, i) =>
              b.href && p.bossPunkte[i] ? (
                <a key={b.id} href={b.href} aria-label={`${b.name} (${b.fach})`}>
                  <title>{`${b.name} · ${b.fach} · ${b.besiegt ? "besiegt" : `${b.herzen} von 5 Herzen übrig`}`}</title>
                  <circle cx={p.bossPunkte[i][0] + 4} cy={p.bossPunkte[i][1] - 16} r={30} fill="transparent" className="cursor-pointer" />
                </a>
              ) : null,
            )}
            {/* Etappen: antippen zeigt Belohnung und Stand */}
            {p.etappenPunkte.map((pt, i) => (
              <g key={i} onClick={() => setOffen(offen === i ? null : i)} className="cursor-pointer" role="button" aria-label={`Etappe ${i + 1}: ${p.etappen[i]?.name}`}>
                {i === p.erreicht && <circle cx={pt[0]} cy={pt[1]} r={26} fill="none" stroke="#ffd772" strokeWidth={2.5} className="exp-puls" style={{ transformOrigin: `${pt[0]}px ${pt[1]}px` }} />}
                {offen === i && <circle cx={pt[0]} cy={pt[1]} r={30} fill="#fff" fillOpacity={0.14} stroke="#fff" strokeWidth={1.5} />}
                <circle cx={pt[0]} cy={pt[1] - 10} r={36} fill="transparent" />
              </g>
            ))}
            {/* Spielfiguren */}
            <circle cx={fx} cy={fy} r={20} fill="#fff" opacity={0.3} style={{ filter: "blur(3px)" }} />
            {p.personen.map((m, i) => (
              <g key={m.id} transform={`translate(${fx + (i - (n - 1) / 2) * 21} ${fy + (i % 2 ? -2 : 3)})`} style={{ pointerEvents: "none" }}>
                <g className="exp-figur" style={{ animationDelay: `${i * 0.35}s`, filter: "drop-shadow(0 5px 5px rgba(5,10,32,.55))" }}>
                  <path d="M0 0c-7-9-15-14-15-25a15 15 0 0 1 30 0c0 11-8 16-15 25Z" fill="#fff" />
                  <circle cy={-25} r={11.5} fill={m.farbe} />
                  <text y={-20} textAnchor="middle" fontSize={13} fontWeight={800} fill={dunkel(m.farbe) ? "#fff" : "#3b2a00"}>
                    {m.name.slice(0, 1).toUpperCase()}
                  </text>
                </g>
              </g>
            ))}
          </svg>
          <div className="pointer-events-none absolute left-5 top-5 sm:left-7 sm:top-6">
            <p className="text-[11px] font-bold tracking-[0.18em] text-[#ffd772]">TEAM-EXPEDITION</p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Winterfeldzug Mannheim</h2>
          </div>
          <div className="pointer-events-none absolute right-4 top-6 hidden gap-2 md:flex">
            {p.personen.map((m) => (
              <span key={m.id} className="exp-pille">
                <i style={{ background: m.farbe }} />
                {m.name}
              </span>
            ))}
            <span className="exp-pille">
              <i style={{ background: "#141a33", boxShadow: "0 0 0 1.5px #8f9cc8 inset" }} />
              Boss-Festung
            </span>
          </div>
          {gewaehlt && offen !== null && (
            <div className="exp-info absolute z-10 w-56 -translate-x-1/2 rounded-2xl border border-white/15 p-3 text-sm shadow-xl" style={prozent([Math.min(p.breite - 130, Math.max(130, p.etappenPunkte[offen][0])), p.etappenPunkte[offen][1] + 26])}>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#8f9cc8]">Etappe {gewaehlt.nr}</p>
              <p className="font-semibold">{gewaehlt.name}</p>
              <p className="text-xs text-[#b7c3e6]">{status(offen)}</p>
              <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold">
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#c4b5fd]">
                  <use href={`#${lohnIcon(gewaehlt.art)}`} />
                </svg>
                {gewaehlt.lohn} für alle
              </p>
              {offen >= p.erreicht && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-[#ffd772]" style={{ width: `${Math.min(100, (p.schritte / gewaehlt.bei) * 100)}%` }} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <aside className="flex flex-col gap-4 border-t border-white/10 bg-[#0b1026]/70 p-5 lg:border-l lg:border-t-0">
        <div>
          <p className="exp-lage">{p.vorbei ? "Lagebericht · beendet" : `Lagebericht · noch ${p.tageRest} ${p.tageRest === 1 ? "Tag" : "Tage"}`}</p>
          <p className="mt-2 text-4xl font-extrabold tabular-nums tracking-tight">
            {zahl(p.schritte)}
            <small className="ml-1.5 text-[13px] font-medium tracking-normal text-[#b7c3e6]">von {zahl(p.ziel)} Schritten</small>
          </p>
          <div className="mt-2.5 flex h-2.5 overflow-hidden rounded-full bg-white/10">
            {p.personen.map((m) => (
              <i key={m.id} style={{ width: `${(m.schritte / p.ziel) * 100}%`, background: m.farbe }} />
            ))}
          </div>
          <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1 text-xs text-[#b7c3e6]">
            {p.personen.map((m) => (
              <span key={m.id}>
                <i className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: m.farbe }} />
                {m.name} <b className="font-semibold text-white">{zahl(m.schritte)}</b>
                {m.heute > 0 && <span className="text-[#ffd772]"> +{zahl(m.heute)} heute</span>}
              </span>
            ))}
          </div>
        </div>
        <div>
          <p className="exp-lage mb-2">Etappen</p>
          <div className="flex flex-col gap-1.5">
            {p.etappen.map((e, i) => (
              <button key={e.nr} type="button" onClick={() => setOffen(offen === i ? null : i)} className={`exp-zeile ${i < p.erreicht ? "da" : i === p.erreicht ? "jetzt" : ""} ${offen === i ? "ring-1 ring-white/50" : ""}`}>
                <span className="f">{e.nr}</span>
                <span className="min-w-0 text-left">
                  <b className="block font-semibold leading-tight">{e.name}</b>
                  <span className="text-[11px] text-[#9fabd2]">{status(i)}</span>
                </span>
                <em>
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#c4b5fd]">
                    <use href={`#${lohnIcon(e.art)}`} />
                  </svg>
                  {e.lohn}
                </em>
              </button>
            ))}
          </div>
        </div>
        {p.steilhang && !p.vorbei && (
          <div className="exp-steil">
            <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-[#ff8a6e]">
              <use href="#i-berg" />
            </svg>
            <div>
              <b className="text-white">Steilhang heute: {p.steilhang}</b>
              <br />
              Euer am wenigsten geübtes Fach zählt doppelt.
            </div>
          </div>
        )}
        {p.bosse.some((b) => b.href) && (
          <div>
            <p className="exp-lage mb-1.5">Boss-Festungen</p>
            {p.bosse
              .filter((b) => b.href)
              .map((b) => (
                <Link key={b.id} href={b.href!} className="flex items-center gap-2.5 rounded-lg px-0.5 py-1 text-[12.5px] transition hover:bg-white/5">
                  <svg viewBox="0 0 48 48" className="h-7 w-7 shrink-0">
                    <path d="M24 2 44 9v15c0 12-9 19-20 22C13 43 4 36 4 24V9Z" fill={b.farbe} fillOpacity={0.2} stroke={b.farbe} strokeWidth={2} />
                    <use href={`#b-${b.id}`} x={11} y={10} width={26} height={26} color={b.farbe} style={{ ["--auge" as string]: "#121a3a" }} />
                  </svg>
                  <span className="min-w-0">
                    <b className="block font-semibold leading-tight">{b.name}</b>
                    <span className="text-[10.5px] text-[#9fabd2]">
                      {b.fach} · {b.datum}
                    </span>
                  </span>
                  <span className="ml-auto flex gap-px">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <svg key={i} viewBox="0 0 24 24" className="h-3 w-3">
                        <use href="#i-herz" color={i < b.herzen ? "#fb7185" : "#2c3560"} />
                      </svg>
                    ))}
                  </span>
                </Link>
              ))}
          </div>
        )}
        <p className="text-[11px] leading-snug text-[#8f9cc8]">Jede gewusste Frage ist ein Schritt für euch beide. An jeder Etappe gibt es die Belohnung für alle.</p>
      </aside>
    </section>
  );
}
