import Link from "next/link";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { besteZeit, heatmap, quote, TAG_NAMEN } from "@/lib/statistik";
import { plusTage, tagKey, wochenStart } from "@/lib/zeit";
import { dauer } from "@/lib/fortschritt";

export const dynamic = "force-dynamic";

const WOCHEN = 10;

/** Lernzeit-Statistik: Kalender-Heatmap, Wochentag × Uhrzeit und wann es am besten sitzt */
export default async function Statistik() {
  const { supabase, user } = await requireUser();
  const ich = user?.id ?? "";
  const start = wochenStart(new Date(), -(WOCHEN - 1));
  const antworten: { created_at: string; bewertung: string }[] = [];
  for (let von = 0; von < 30_000; von += 1000) {
    const { data } = await supabase.from("antworten").select("created_at, bewertung").eq("user_id", ich).order("created_at").range(von, von + 999);
    antworten.push(...((data ?? []) as typeof antworten));
    if (!data || data.length < 1000) break;
  }
  const [{ data: lz }, { data: pomo }] = await Promise.all([
    supabase.from("lernzeit").select("tag, sekunden").eq("user_id", ich).gte("tag", start),
    supabase.from("lernsessions").select("minuten").eq("user_id", ich).eq("status", "fertig"),
  ]);
  const proTag = new Map<string, number>();
  for (const z of (lz ?? []) as { tag: string; sekunden: number }[]) proTag.set(z.tag, (proTag.get(z.tag) ?? 0) + z.sekunden);
  const fragenProTag = new Map<string, number>();
  for (const a of antworten) {
    const t = tagKey(new Date(a.created_at));
    if (t >= start) fragenProTag.set(t, (fragenProTag.get(t) ?? 0) + 1);
  }
  const h = heatmap(antworten);
  const beste = besteZeit(h.proStunde);
  const maxTag = Math.max(1, ...proTag.values());
  const gesamtSek = [...proTag.values()].reduce((a, b) => a + b, 0);
  const lernTage = [...proTag.values()].filter((s) => s >= 300).length;
  const pomodoros = (pomo ?? []).length;
  const besterTag = h.proTag.map((z, i) => ({ i, n: z.n })).sort((a, b) => b.n - a.n)[0];
  const heute = tagKey(new Date());

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <h1 className="seitentitel">Lernzeit</h1>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            [dauer(gesamtSek), `gelernt in ${WOCHEN} Wochen`],
            [String(lernTage), "Tage mit 5+ Minuten"],
            [String(pomodoros), "🍅 Lern-Timer-Runden"],
            [beste ? `${beste.von}–${beste.bis} Uhr` : "–", beste ? `beste Zeit (${Math.round(beste.quote * 100)} % gewusst)` : "beste Zeit (noch zu wenig Daten)"],
          ].map(([z, t]) => (
            <div key={t} className="karte !p-3 text-center">
              <div className="text-xl font-semibold tabular-nums sm:text-2xl">{z}</div>
              <div className="text-xs text-zinc-500">{t}</div>
            </div>
          ))}
        </div>

        {beste && (
          <p className="karte text-sm">
            💡 Zwischen <b>{beste.von} und {beste.bis} Uhr</b> weißt du am meisten ({Math.round(beste.quote * 100)} % von {beste.n} Antworten).
            {besterTag?.n ? (
              <>
                {" "}
                Am meisten lernst du am <b>{["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"][besterTag.i]}</b>.
              </>
            ) : null}{" "}
            Schwere Themen am besten in dieses Zeitfenster legen.
          </p>
        )}

        <section className="karte flex flex-col gap-2">
          <h2 className="abschnitt">Die letzten {WOCHEN} Wochen</h2>
          <div className="flex gap-1 overflow-x-auto pb-1">
            <div className="flex flex-col gap-1 pr-1 text-[10px] leading-[14px] text-zinc-400">
              {TAG_NAMEN.map((t) => (
                <span key={t} className="h-3.5 sm:h-4">
                  {t}
                </span>
              ))}
            </div>
            {Array.from({ length: WOCHEN }, (_, w) => (
              <div key={w} className="flex flex-col gap-1">
                {Array.from({ length: 7 }, (_, d) => {
                  const tag = plusTage(start, w * 7 + d);
                  const sek = proTag.get(tag) ?? 0;
                  const anteil = sek / maxTag;
                  const zukunft = tag > heute;
                  return (
                    <span
                      key={d}
                      title={`${tag}: ${dauer(sek)}, ${fragenProTag.get(tag) ?? 0} Fragen`}
                      className={`block h-3.5 w-3.5 rounded-[3px] sm:h-4 sm:w-4 ${zukunft ? "opacity-0" : ""} ${tag === heute ? "ring-1 ring-zinc-500" : ""}`}
                      style={{ background: sek ? `color-mix(in srgb, #10b981 ${Math.round(25 + anteil * 75)}%, transparent)` : "rgb(127 127 127 / 0.13)" }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          <p className="text-xs text-zinc-400">Je dunkler, desto länger gelernt (Lesen, Fragen, Karteikarten).</p>
        </section>

        <section className="karte flex flex-col gap-2">
          <h2 className="abschnitt">Wann du lernst (alle Antworten)</h2>
          <div className="overflow-x-auto">
            <div className="grid min-w-[560px] gap-[3px]" style={{ gridTemplateColumns: "28px repeat(24, minmax(0, 1fr))" }}>
              <span />
              {Array.from({ length: 24 }, (_, s) => (
                <span key={s} className="text-center text-[10px] text-zinc-400">
                  {s % 3 === 0 ? s : ""}
                </span>
              ))}
              {h.zellen.map((reihe, t) => (
                <div key={t} className="contents">
                  <span className="text-[11px] leading-5 text-zinc-500">{TAG_NAMEN[t]}</span>
                  {reihe.map((z, s) => {
                    const q = quote(z);
                    return (
                      <span
                        key={s}
                        title={`${TAG_NAMEN[t]} ${s}–${s + 1} Uhr: ${z.n} Antworten${z.n ? `, ${Math.round(q * 100)} % gewusst` : ""}`}
                        className="h-5 rounded-[3px]"
                        style={{ background: z.n ? `color-mix(in srgb, ${q >= 0.7 ? "#10b981" : q >= 0.45 ? "#f59e0b" : "#ef4444"} ${Math.round(20 + (z.n / h.maxN) * 80)}%, transparent)` : "rgb(127 127 127 / 0.1)" }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <p className="text-xs text-zinc-400">Je kräftiger, desto mehr Fragen. Farbe = wie gut es saß: grün ab 70 %, gelb ab 45 %, sonst rot.</p>
        </section>

        <section className="karte flex flex-col gap-2">
          <h2 className="abschnitt">Trefferquote nach Uhrzeit</h2>
          <div className="flex h-28 items-end gap-[3px]">
            {h.proStunde.map((z, s) => (
              <div key={s} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${s} Uhr: ${z.n} Antworten, ${Math.round(quote(z) * 100)} %`}>
                <span className={`w-full rounded-t ${z.n >= 10 ? "bg-accent-500" : "bg-zinc-300 dark:bg-zinc-700"}`} style={{ height: `${Math.max(2, quote(z) * 100)}%` }} />
                <span className="text-[9px] text-zinc-400">{s % 3 === 0 ? s : ""}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-zinc-400">Grau = weniger als 10 Antworten in der Stunde, noch nicht aussagekräftig.</p>
        </section>
      </main>
    </>
  );
}
