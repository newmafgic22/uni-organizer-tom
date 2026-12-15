import Link from "next/link";
import { Chips, Segment } from "@/components/Auswahl";
import { Nav } from "@/components/Nav";
import { Karteikasten, type KastenKarte } from "@/components/Karteikasten";
import { requireUser } from "@/lib/supabase/server";
import { ladeKartei } from "@/lib/karteikartenDaten";
import { FAECHER, QUELLEN, kartei, stapel, type Modus, type Quelle } from "@/lib/karteikarten";
import { markdown } from "@/lib/markdown";
import { kurz, kursFarbe } from "@/lib/farben";

export const dynamic = "force-dynamic";

const MODI: { id: Modus; name: string; text: string }[] = [
  { id: "faellig", name: "Lernkartei", text: "Fällige Karten, danach neue" },
  { id: "neu", name: "Nur neue", text: "Karten, die du noch nie hattest" },
  { id: "alle", name: "Alle gemischt", text: "Querbeet durch alles" },
];

type Such = { fach?: string; quelle?: string; modus?: string; anzahl?: string };

export default async function Karteikarten({ searchParams }: { searchParams: Promise<Such> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireUser();
  const d = await ladeKartei(supabase, user!.id);
  const faecher = d.faecher.filter((f) => d.karten.some((k) => k.faecher.includes(f.id)));
  const fach = faecher.find((f) => f.id === sp.fach) ?? null;
  const quellen = (sp.quelle ?? "").split(",").filter((q): q is Quelle => QUELLEN.some((x) => x.id === q));
  const modus: Modus = MODI.some((m) => m.id === sp.modus) ? (sp.modus as Modus) : "faellig";
  const anzahl = [10, 20, 30, 50].includes(Number(sp.anzahl)) ? Number(sp.anzahl) : 20;

  const imFach = d.karten.filter((k) => !fach || k.faecher.includes(fach.id));
  const auswahl = imFach.filter((k) => !quellen.length || quellen.includes(k.quelle));
  const statusVon = new Map(d.status.map((s) => [s.schluessel, s]));
  const status = auswahl.map((k) => statusVon.get(k.schluessel)!);
  const runde = stapel(status, modus, anzahl);
  const nach = new Map(auswahl.map((k) => [k.schluessel, k]));
  const fachName = new Map(d.faecher.map((f) => [f.id, kurz(f.name)]));
  const karten: KastenKarte[] = runde.map((s) => {
    const k = nach.get(s)!;
    const name = k.faecher[0] ? fachName.get(k.faecher[0]) : undefined;
    return {
      schluessel: k.schluessel,
      quelle: k.quelle,
      courseId: k.courseId,
      vorneHtml: markdown(k.vorne),
      hintenHtml: markdown(k.hinten),
      info: k.info,
      link: k.link,
      fachName: name,
      farbe: name ? kursFarbe(name) : "#6366f1",
      fach: statusVon.get(s)!.neu ? 0 : statusVon.get(s)!.fach,
    };
  });
  const faellig = status.filter((s) => s.faellig).length;
  const neu = status.filter((s) => s.neu).length;
  const kasten = kartei(status);
  const proQuelle = (q: Quelle) => imFach.filter((k) => k.quelle === q).length;

  const url = (x: Partial<Such>) => {
    const p = new URLSearchParams();
    const v = { fach: fach?.id, quelle: quellen.join(","), modus, anzahl: String(anzahl), ...x };
    if (v.fach) p.set("fach", v.fach);
    if (v.quelle) p.set("quelle", v.quelle);
    if (v.modus && v.modus !== "faellig") p.set("modus", v.modus);
    if (v.anzahl && v.anzahl !== "20") p.set("anzahl", v.anzahl);
    const s = p.toString();
    return `/lernen/karteikarten${s ? `?${s}` : ""}`;
  };
  const quelleUmschalten = (q: Quelle) => {
    const n = quellen.includes(q) ? quellen.filter((x) => x !== q) : [...quellen, q];
    return url({ quelle: n.length === QUELLEN.length ? "" : n.join(",") });
  };
  // Quellen-Filter nur, wenn es Karten aus mehreren Quellen gibt
  const mitQuelle = QUELLEN.filter((q) => proQuelle(q.id) > 0);

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="seitentitel">Karteikarten</h1>
            <p className="mt-1 text-sm text-zinc-500">Umdrehen, ehrlich sein, weiter. Was sitzt, wandert in der Lernkartei nach hinten und kommt seltener.</p>
          </div>
          <Link href={`/lernen/karteikarten/eigene${fach ? `?fach=${fach.id}` : ""}`} className="knopf-2">
            ✍️ Eigene Karten ({d.eigene.length})
          </Link>
        </div>

        {/* Auswahl */}
        <div className="flex flex-col gap-2">
          {faecher.length > 1 && (
            <Chips
              name="Fach"
              gewaehlt={[fach?.id ?? ""]}
              optionen={[
                { wert: "", text: "Alle Fächer", href: url({ fach: "" }) },
                ...faecher.map((f) => ({
                  wert: f.id,
                  text: (
                    <>
                      <span className="inline-block h-2 w-2 rounded-full" style={{ background: kursFarbe(kurz(f.name)) }} aria-hidden />
                      {kurz(f.name)}
                    </>
                  ),
                  href: url({ fach: f.id }),
                })),
              ]}
            />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {mitQuelle.length > 1 && (
              <Chips
                name="Quelle"
                gewaehlt={mitQuelle.filter((q) => !quellen.length || quellen.includes(q.id)).map((q) => q.id)}
                optionen={mitQuelle.map((q) => ({ wert: q.id, text: q.name, anzahl: proQuelle(q.id), href: quelleUmschalten(q.id) }))}
              />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Segment name="Modus" wert={modus} optionen={MODI.map((m) => ({ wert: m.id, text: m.name, titel: m.text, href: url({ modus: m.id }) }))} />
            <span className="ml-auto flex items-center gap-2 text-xs text-zinc-500">
              Pro Runde
              <Segment name="Karten pro Runde" klein wert={String(anzahl)} optionen={[10, 20, 30, 50].map((n) => ({ wert: String(n), text: String(n), href: url({ anzahl: String(n) }) }))} />
            </span>
          </div>
        </div>

        {/* Lernkartei-Überblick */}
        {status.length > 0 && (
          <div className="karte !py-3 flex flex-col gap-2">
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="chip">{faellig} fällig</span>
              <span className="chip">{neu} neu</span>
              <span className="chip">{status.length} Karten</span>
            </div>
            <div className="flex items-end gap-1.5" aria-label="Lernkartei">
              {kasten.map((n, i) => {
                const max = Math.max(...kasten, 1);
                return (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <span className="text-[11px] tabular-nums text-zinc-500">{n}</span>
                    <span className="w-full rounded-md bg-accent-500/80" style={{ height: `${Math.max(3, (n / max) * 44)}px`, opacity: i === 0 ? 0.35 : 0.45 + (i / FAECHER) * 0.55 }} />
                    <span className="text-[10px] text-zinc-400">{i === 0 ? "neu" : i === FAECHER ? "sitzt" : `Fach ${i}`}</span>
                  </div>
                );
              })}
            </div>
            <details className="text-zinc-500">
              <summary className="cursor-pointer text-xs">Wie funktioniert die Lernkartei?</summary>
              <p className="mt-1 text-xs">
                Gewusst schiebt die Karte ein Fach weiter: Sie kommt nach 1, 3, 7, 14 und dann 30 Tagen wieder (vor der Klausur kürzer). Nochmal holt sie zurück in Fach 1, und in der Runde kommt sie direkt am Ende nochmal dran. Jede Karte zählt XP wie eine Frage.
              </p>
            </details>
          </div>
        )}

        {karten.length ? (
          <Karteikasten
            key={runde.join("|")}
            karten={karten}
            ende={
              <div className="flex flex-wrap justify-center gap-2">
                <a href={url({})} className="knopf">
                  Nächste Runde
                </a>
                <Link href="/duell" className="knopf-2">
                  Zur Rangliste
                </Link>
              </div>
            }
          />
        ) : (
          <div className="karte flex flex-col items-start gap-2">
            {status.length ? (
              <>
                <p className="font-medium">{modus === "neu" ? "Du hast alle Karten schon einmal gelernt. 🎉" : "Heute ist nichts mehr fällig. 🎉"}</p>
                <div className="flex flex-wrap gap-2">
                  {modus !== "alle" && (
                    <Link href={url({ modus: "alle" })} className="knopf">
                      Trotzdem alle durchgehen
                    </Link>
                  )}
                  <Link href={`/lernen/karteikarten/eigene${fach ? `?fach=${fach.id}` : ""}`} className="knopf-2">
                    Eigene Karte schreiben
                  </Link>
                </div>
              </>
            ) : (
              <>
                <p className="font-medium">Hier gibt es noch keine Karten.</p>
                <p className="text-sm text-zinc-500">
                  Fachbegriffe und KI-Karten erstellt der Lernlauf aus deinen Zusammenfassungen, in Klausur-Reihenfolge.
                  {d.kiOffen > 0 ? ` Für ${d.kiOffen} Themen wartet er noch.` : ""} Eigene Karten kannst du jederzeit schreiben.
                </p>
                <Link href={`/lernen/karteikarten/eigene${fach ? `?fach=${fach.id}` : ""}`} className="knopf">
                  Eigene Karte schreiben
                </Link>
              </>
            )}
          </div>
        )}
      </main>
    </>
  );
}
