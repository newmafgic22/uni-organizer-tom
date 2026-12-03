"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import type { Karte } from "@/components/Abfrage";
import { quizAntwort } from "@/app/duell/spielActions";
import { quizKaestchen, quizPunkte, type Profil, type QuizAntwort } from "@/lib/spiel";
import type { QuizZeile } from "@/lib/spielDaten";

type Person = { id: string; name: string; farbe: string; profil: Profil | null };

const esc = (s: string) => (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
const sek = (ms: number) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`;

export function TagesQuiz({
  karten,
  start,
  ich,
  andere,
  serie,
  tag,
}: {
  karten: Karte[];
  start: { antworten: QuizAntwort[]; fertig: boolean };
  ich: Person;
  andere: (Person & { zeile: QuizZeile | null })[];
  serie: number;
  tag: string;
}) {
  const router = useRouter();
  const [antworten, setAntworten] = useState<QuizAntwort[]>(start.antworten);
  const [laeuft, setLaeuft] = useState(start.antworten.length > 0 && !start.fertig);
  const [aufgedeckt, setAufgedeckt] = useState(false);
  const [gewaehlt, setGewaehlt] = useState<number[]>([]);
  const [t0, setT0] = useState(() => Date.now());
  const [jetzt, setJetzt] = useState(() => Date.now());
  const [sendet, setSendet] = useState(false);
  const [kopiert, setKopiert] = useState(false);
  const fertig = antworten.length >= karten.length;
  const idx = aufgedeckt ? antworten.length - 1 : antworten.length;
  const k = karten[idx];

  useEffect(() => {
    if (!laeuft || aufgedeckt || fertig) return;
    const id = setInterval(() => setJetzt(Date.now()), 100);
    return () => clearInterval(id);
  }, [laeuft, aufgedeckt, fertig]);

  const einloggen = async () => {
    if (sendet || !gewaehlt.length) return;
    setSendet(true);
    const ms = Date.now() - t0;
    const r = await quizAntwort(antworten.length, gewaehlt, ms).catch(() => null);
    setSendet(false);
    if (!r?.ok || !r.b) {
      router.refresh();
      return;
    }
    setAntworten((a) => [...a, { b: r.b!, ms, g: gewaehlt }]);
    setAufgedeckt(true);
  };

  const weiter = () => {
    setAufgedeckt(false);
    setGewaehlt([]);
    setT0(Date.now());
    setJetzt(Date.now());
    if (antworten.length >= karten.length) router.refresh();
  };

  // Tastatur: 1–4 ankreuzen, Enter einloggen/weiter
  useEffect(() => {
    if (!laeuft) return;
    const taste = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "TEXTAREA" || (e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "Enter") {
        e.preventDefault();
        if (aufgedeckt) weiter();
        else einloggen();
      }
      const i = Number(e.key) - 1;
      if (!aufgedeckt && i >= 0 && i < (k?.optionen?.length ?? 0)) setGewaehlt((g) => (g.includes(i) ? g.filter((x) => x !== i) : [...g, i]));
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  });

  if (!laeuft && !fertig) {
    return (
      <div className="karte flex flex-col items-center gap-4 !py-10 text-center">
        <p className="text-5xl">🧩</p>
        <p className="text-lg font-semibold">3 Multiple-Choice-Fragen. Die Zeit läuft mit (zählt bei Gleichstand).</p>
        <p className="max-w-md text-sm text-zinc-500">
          Gewusst +20 XP, teilweise +10 XP, alle drei richtig nochmal +20 XP. Das Ergebnis der anderen siehst du erst, wenn du selbst gespielt hast.
        </p>
        {andere.map((a) => (
          <p key={a.id} className="flex items-center gap-2 text-sm text-zinc-500">
            <Avatar name={a.name} farbe={a.farbe} groesse={22} profil={a.profil} />
            {a.zeile ? `${a.name} hat heute schon gespielt 👀` : `${a.name} hat heute noch nicht gespielt`}
          </p>
        ))}
        <button
          className="knopf !px-6 !py-3 text-base"
          onClick={() => {
            setLaeuft(true);
            setT0(Date.now());
          }}
        >
          Los geht&apos;s
        </button>
      </div>
    );
  }

  if (fertig && !aufgedeckt) return <Ergebnis antworten={antworten} ich={ich} andere={andere} serie={serie} tag={tag} kopiert={kopiert} setKopiert={setKopiert} karten={karten} />;

  const meine = aufgedeckt ? antworten[idx] : null;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {karten.map((_, i) => (
          <span
            key={i}
            className={`h-2.5 flex-1 rounded-full ${
              i < antworten.length ? (antworten[i].b === "richtig" ? "bg-emerald-500" : antworten[i].b === "teilweise" ? "bg-amber-400" : "bg-red-500") : i === idx ? "bg-accent-400" : "bg-zinc-200 dark:bg-zinc-700"
            }`}
          />
        ))}
        <span className="w-16 text-right text-sm font-bold tabular-nums">{meine ? sek(meine.ms) : sek(jetzt - t0)}</span>
      </div>
      {k && (
        <div key={idx} className="karte karte-rein flex flex-col gap-4 !p-5 sm:!p-7">
          <p className="text-xs text-zinc-500">
            Frage {idx + 1}/3 · {k.thema}
          </p>
          <div className="text-lg font-semibold leading-snug sm:text-xl" dangerouslySetInnerHTML={{ __html: k.h?.frage ?? esc(k.frage) }} />
          <div className="flex flex-col gap-2">
            {!meine && <p className="text-xs text-zinc-500">Alle richtigen Aussagen ankreuzen (eine oder mehrere).</p>}
            {k.optionen!.map((o, i) => {
              const an = meine?.g ? meine.g.includes(i) : gewaehlt.includes(i);
              const farbe = !meine
                ? an
                  ? "border-accent-500 bg-accent-50 dark:bg-accent-500/10"
                  : "border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800/60"
                : o.richtig
                  ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10"
                  : an
                    ? "border-red-400 bg-red-50 dark:bg-red-500/10"
                    : "border-zinc-200 opacity-60 dark:border-zinc-700";
              return (
                <button
                  key={i}
                  disabled={!!meine}
                  onClick={() => setGewaehlt((g) => (g.includes(i) ? g.filter((x) => x !== i) : [...g, i]))}
                  className={`flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-colors ${farbe}`}
                >
                  <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 text-[10px] font-bold ${an ? "border-accent-500 bg-accent-500 text-white" : "border-zinc-300 text-zinc-400 dark:border-zinc-600"}`}>
                    {an ? "✓" : <span className="hidden lg:inline">{i + 1}</span>}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-medium" dangerouslySetInnerHTML={{ __html: o.html ?? esc(o.text) }} />
                    {meine && (o.erklaerungHtml || o.erklaerung) && <span className="mt-1 block text-sm text-zinc-600 dark:text-zinc-400" dangerouslySetInnerHTML={{ __html: o.erklaerungHtml ?? esc(o.erklaerung!) }} />}
                  </span>
                </button>
              );
            })}
          </div>
          {meine && k.antwort.trim() && <div className="antwort-rein rounded-xl border-l-4 border-accent-400 bg-zinc-50 p-4 leading-relaxed dark:bg-zinc-800/60" dangerouslySetInnerHTML={{ __html: k.h?.antwort ?? esc(k.antwort) }} />}
          {meine ? (
            <>
              <p className={`text-center font-semibold ${meine.b === "richtig" ? "text-emerald-600" : meine.b === "teilweise" ? "text-amber-600" : "text-red-600"}`}>
                {meine.b === "richtig" ? "✓ Gewusst! +20 XP" : meine.b === "teilweise" ? "~ Teilweise +10 XP" : "✗ Leider nicht"}
              </p>
              <button className="knopf !py-3 text-base" onClick={weiter}>
                {idx + 1 >= karten.length ? "Zum Ergebnis 🏁" : "Nächste Frage →"}
              </button>
            </>
          ) : (
            <button className="knopf !py-3 text-base" disabled={sendet || !gewaehlt.length} onClick={einloggen}>
              🔒 Antwort einloggen
            </button>
          )}
        </div>
      )}
      <p className="hidden text-center text-xs text-zinc-400 lg:block">Tastatur: 1–4 ankreuzen · Enter einloggen bzw. weiter</p>
    </div>
  );
}

function Ergebnis({
  antworten,
  ich,
  andere,
  serie,
  tag,
  kopiert,
  setKopiert,
  karten,
}: {
  antworten: QuizAntwort[];
  ich: Person;
  andere: (Person & { zeile: QuizZeile | null })[];
  serie: number;
  tag: string;
  kopiert: boolean;
  setKopiert: (b: boolean) => void;
  karten: Karte[];
}) {
  const ms = antworten.reduce((s, a) => s + a.ms, 0);
  const xp = quizPunkte(antworten);
  const datum = new Date(`${tag}T12:00:00Z`).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
  const text = `Uni-Quiz ${datum}: ${quizKaestchen(antworten)} in ${sek(ms)}`;
  const zeilen = [{ p: ich, a: antworten, ms, du: true }, ...andere.filter((x) => x.zeile).map((x) => ({ p: x as Person, a: x.zeile!.antworten, ms: x.zeile!.ms, du: false }))].sort(
    (x, y) => quizPunkte(y.a) - quizPunkte(x.a) || x.ms - y.ms,
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="karte flex flex-col items-center gap-2 !py-8 text-center">
        <p className="text-4xl tracking-widest">{quizKaestchen(antworten)}</p>
        <p className="text-xl font-semibold">
          {antworten.filter((a) => a.b === "richtig").length}/3 gewusst · {sek(ms)}
        </p>
        <p className="text-sm text-zinc-500">
          +{xp} XP{serie > 1 ? ` · 🔥 ${serie} Tage in Folge gespielt` : ""}
        </p>
        <button
          className="knopf-2 mt-2"
          onClick={() => {
            navigator.clipboard?.writeText(text).then(() => setKopiert(true)).catch(() => {});
          }}
        >
          {kopiert ? "✓ Kopiert" : "📋 Ergebnis kopieren"}
        </button>
      </div>
      <section className="karte flex flex-col gap-2">
        <h2 className="abschnitt">Heute im Vergleich</h2>
        {zeilen.map((z, i) => (
          <div key={z.p.id} className="flex items-center gap-3 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/50">
            <span className="w-6 text-center text-lg">{zeilen.length > 1 ? (i === 0 ? "🥇" : "🥈") : ""}</span>
            <Avatar name={z.p.name} farbe={z.p.farbe} groesse={30} profil={z.p.profil} />
            <span className="min-w-0 flex-1 font-medium">{z.du ? "Du" : z.p.name}</span>
            <span className="text-xl tracking-wider">{quizKaestchen(z.a)}</span>
            <span className="w-16 text-right text-sm tabular-nums text-zinc-500">{sek(z.ms)}</span>
          </div>
        ))}
        {andere
          .filter((x) => !x.zeile)
          .map((x) => (
            <p key={x.id} className="text-sm text-zinc-500">
              {x.name} hat heute noch nicht gespielt. Stups {x.name} doch auf der Duell-Seite an! 👋
            </p>
          ))}
      </section>
      <section className="karte flex flex-col gap-2">
        <h2 className="abschnitt">Die Fragen von heute</h2>
        {karten.map((k, i) => (
          <p key={i} className="flex items-start gap-2 text-sm">
            <span>{antworten[i]?.b === "richtig" ? "🟩" : antworten[i]?.b === "teilweise" ? "🟨" : "🟥"}</span>
            <span className="min-w-0 flex-1" dangerouslySetInnerHTML={{ __html: k.h?.frage ?? esc(k.frage) }} />
          </p>
        ))}
      </section>
      <Link href="/duell" className="knopf-2 self-start">
        ← Zurück zum Duell
      </Link>
    </div>
  );
}
