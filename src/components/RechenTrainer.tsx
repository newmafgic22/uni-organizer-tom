"use client";
import { Chips } from "@/components/Auswahl";
import { useEffect, useMemo, useState } from "react";
import type { RechenCheck } from "@/lib/rechnen";
import { rechnenGespeichert } from "@/app/lernen/rechnen/actions";
import { StelleKnopf } from "@/components/FrageWerkzeuge";

export type RechenAufgabe = {
  id: string;
  quelle: "formel" | "uebung" | "altklausur";
  titel: string;
  gruppe: string;
  aufgabe: string;
  schritte: string[];
  ergebnis: string;
  h: { aufgabe: string; schritte: string[]; ergebnis: string; formel?: string };
  ref: { t: string; art: "katalog" | "aufgabe"; n: number; afb: number } | null;
  themaId?: string;
};

type Check = RechenCheck & { h?: { feedback: string; tipp?: string; kommentare: (string | null)[] } };
const QUELLEN = { formel: "Formelsammlung", uebung: "Übungen", altklausur: "Altklausuren" } as const;
const B_TEXT = { richtig: "✓ Richtig", teilweise: "~ Teilweise richtig", falsch: "✗ Noch nicht" } as const;

function mischen<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export function RechenTrainer({ aufgaben, fach, start }: { aufgaben: RechenAufgabe[]; fach: string; start?: string }) {
  const [quelle, setQuelle] = useState<keyof typeof QUELLEN | "">("");
  const [reihe, setReihe] = useState<RechenAufgabe[]>(aufgaben);
  useEffect(() => {
    const m = mischen(aufgaben);
    const s = start ? m.findIndex((a) => a.id === start) : -1;
    if (s > 0) m.unshift(...m.splice(s, 1));
    setReihe(m);
  }, [aufgaben, start]);
  const liste = useMemo(() => reihe.filter((a) => !quelle || a.quelle === quelle), [reihe, quelle]);
  const [pos, setPos] = useState(0);
  const [variante, setVariante] = useState<RechenAufgabe | null>(null);
  const [rechenweg, setRechenweg] = useState("");
  const [antwort, setAntwort] = useState("");
  const [check, setCheck] = useState<Check | null>(null);
  const [laedt, setLaedt] = useState<"" | "pruefen" | "variante">("");
  const [fehler, setFehler] = useState("");
  const [tipps, setTipps] = useState(0);
  const [loesung, setLoesung] = useState(false);
  const [geschafft, setGeschafft] = useState({ richtig: 0, gesamt: 0 });
  const [gespeichert, setGespeichert] = useState(false);

  const basis = liste[pos % Math.max(1, liste.length)];
  const a = variante ?? basis;
  const anzahl = (q: keyof typeof QUELLEN) => aufgaben.filter((x) => x.quelle === q).length;

  function zuruecksetzen() {
    setRechenweg("");
    setAntwort("");
    setCheck(null);
    setFehler("");
    setTipps(0);
    setLoesung(false);
    setGespeichert(false);
  }

  async function ki(aktion: "pruefen" | "variante") {
    setLaedt(aktion);
    setFehler("");
    try {
      const r = await fetch("/api/rechnen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aktion, fach, aufgabe: a.aufgabe, schritte: a.schritte, ergebnis: a.ergebnis, rechenweg, antwort }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.fehler ?? "Hat nicht geklappt");
      if (aktion === "variante") {
        zuruecksetzen();
        setVariante({ ...basis, id: `${basis.id}-v${Date.now()}`, aufgabe: j.aufgabe, schritte: j.schritte, ergebnis: j.ergebnis, h: { ...j.h, formel: basis.h.formel }, ref: null });
      } else setCheck(j);
    } catch (e) {
      setFehler((e as Error).message || "Hat nicht geklappt");
    }
    setLaedt("");
  }

  async function speichern(b: "richtig" | "teilweise" | "falsch") {
    if (gespeichert) return;
    setGespeichert(true);
    setGeschafft((g) => ({ richtig: g.richtig + (b === "richtig" ? 1 : 0), gesamt: g.gesamt + 1 }));
    await rechnenGespeichert({ ref: a.ref, bewertung: b, titel: a.titel }).catch(() => {});
  }

  function waehle(q: keyof typeof QUELLEN | "") {
    zuruecksetzen();
    setVariante(null);
    setQuelle(q);
    setPos(0);
  }

  function weiter() {
    zuruecksetzen();
    setVariante(null);
    setPos((p) => p + 1);
  }

  if (!a) return <p className="karte text-sm text-zinc-500">Keine Aufgaben für diesen Filter.</p>;
  const ergebnisBewertung = check?.bewertung;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(QUELLEN) as (keyof typeof QUELLEN)[]).filter((q) => anzahl(q)).length > 1 && (
          <Chips
            name="Quelle"
            gewaehlt={[quelle]}
            onChange={(w) => waehle(w as never)}
            optionen={[
              { wert: "", text: "Alle", anzahl: aufgaben.length },
              ...(Object.keys(QUELLEN) as (keyof typeof QUELLEN)[]).filter((q) => anzahl(q)).map((q) => ({ wert: q, text: QUELLEN[q], anzahl: anzahl(q) })),
            ]}
          />
        )}
        {geschafft.gesamt > 0 && (
          <span className="ml-auto text-sm text-zinc-500 tabular-nums">
            {geschafft.richtig}/{geschafft.gesamt} richtig
          </span>
        )}
      </div>

      <div key={a.id} className="karte karte-rein flex flex-col gap-4 !p-5 sm:!p-7">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="chip">{QUELLEN[a.quelle]}</span>
            {variante && <span className="chip !bg-violet-100 !text-violet-800 dark:!bg-violet-500/20 dark:!text-violet-200">🎲 neue Zahlen</span>}
            <span className="truncate">{a.titel}</span>
          </span>
          <span className="tabular-nums">
            {(pos % liste.length) + 1} / {liste.length}
          </span>
        </div>
        {a.h.formel && <div className="overflow-x-auto rounded-xl bg-zinc-50 px-3 py-2 text-center dark:bg-zinc-800/60" dangerouslySetInnerHTML={{ __html: a.h.formel }} />}
        <div className="text-lg font-semibold leading-snug [&_.katex]:text-[1.05em]" dangerouslySetInnerHTML={{ __html: a.h.aufgabe }} />

        {/* Tipps: Schritte der Musterlösung einzeln aufdecken */}
        {tipps > 0 && !loesung && (
          <div className="flex flex-col gap-2">
            {a.h.schritte.slice(0, tipps).map((s, i) => (
              <div key={i} className="karte-rein flex gap-3 rounded-xl bg-amber-50 p-3 text-sm dark:bg-amber-500/10">
                <span className="font-bold text-amber-700 dark:text-amber-300">{i + 1}.</span>
                <div className="min-w-0" dangerouslySetInnerHTML={{ __html: s }} />
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <textarea
            value={rechenweg}
            onChange={(e) => setRechenweg(e.target.value)}
            rows={Math.min(12, Math.max(4, rechenweg.split("\n").length + 1))}
            maxLength={4000}
            placeholder={"Dein Rechenweg, eine Zeile pro Schritt, z. B.\nQ = 100 − 2·20 = 60\nε = −2 · 20/60 ≈ −0,67"}
            className="eingabe resize-y font-mono text-sm leading-relaxed"
          />
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-sm font-medium">Ergebnis:</span>
            <input
              value={antwort}
              onChange={(e) => setAntwort(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.ctrlKey || e.metaKey || !rechenweg) && ki("pruefen")}
              maxLength={300}
              placeholder="z. B. −0,67"
              className="eingabe !py-1.5 tabular-nums"
            />
          </div>
        </div>

        {fehler && <p className="text-sm text-red-600">{fehler}</p>}

        {check && (
          <div className="flex flex-col gap-2">
            <p className={`text-base font-semibold ${{ richtig: "text-emerald-600", teilweise: "text-amber-600", falsch: "text-red-600" }[check.bewertung]}`}>
              {B_TEXT[check.bewertung]} {check.ergebnisOk ? "· Ergebnis stimmt" : antwort ? "· Ergebnis stimmt nicht" : ""}
            </p>
            {check.schritte.length > 0 && (
              <ol className="flex flex-col gap-1 text-sm">
                {check.schritte.map((s, i) => (
                  <li key={i} className={`flex gap-2 rounded-lg px-2 py-1.5 ${s.ok === false ? "bg-red-50 dark:bg-red-500/10" : s.ok ? "bg-emerald-50 dark:bg-emerald-500/10" : "bg-zinc-50 dark:bg-zinc-800/60"}`}>
                    <span className="shrink-0">{s.ok === false ? "✗" : s.ok ? "✓" : "·"}</span>
                    <span className="min-w-0">
                      <span className="font-mono">{s.text}</span>
                      {check.h?.kommentare[i] && <span className="block text-zinc-600 dark:text-zinc-300" dangerouslySetInnerHTML={{ __html: check.h.kommentare[i]! }} />}
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {check.h?.feedback && <p className="rounded-xl bg-violet-50 p-3 text-sm dark:bg-violet-500/10" dangerouslySetInnerHTML={{ __html: `✨ ${check.h.feedback}` }} />}
            {check.h?.tipp && check.bewertung !== "richtig" && <p className="kasten kasten-tipp !m-0 text-sm" dangerouslySetInnerHTML={{ __html: `💡 ${check.h.tipp}` }} />}
          </div>
        )}

        {loesung && (
          <div className="flex flex-col gap-2">
            {a.h.schritte.map((s, i) => (
              <div key={i} className="flex gap-3 rounded-xl bg-zinc-50 p-3 text-sm dark:bg-zinc-800/60">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent-100 text-xs font-bold text-accent-700 dark:bg-accent-500/20 dark:text-accent-300">{i + 1}</span>
                <div className="min-w-0 leading-relaxed" dangerouslySetInnerHTML={{ __html: s }} />
              </div>
            ))}
            <div className="antwort-rein rounded-xl border-l-4 border-accent-400 bg-zinc-50 p-4 leading-relaxed dark:bg-zinc-800/60">
              <span className="text-xs font-semibold text-zinc-500">Ergebnis</span>
              <div dangerouslySetInnerHTML={{ __html: a.h.ergebnis }} />
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {!check || check.bewertung !== "richtig" ? (
            <button className="knopf flex-1 !py-3 sm:flex-none sm:!py-2" disabled={!!laedt || (!rechenweg.trim() && !antwort.trim())} onClick={() => ki("pruefen")}>
              {laedt === "pruefen" ? "KI prüft …" : check ? "✨ Nochmal prüfen" : "✨ Rechenweg prüfen"}
            </button>
          ) : null}
          {!loesung && tipps < a.schritte.length && (
            <button className="knopf-2" onClick={() => setTipps((t) => t + 1)}>
              💡 {tipps ? "Nächster Schritt" : "Tipp"} ({tipps}/{a.schritte.length})
            </button>
          )}
          {!loesung && (
            <button className="knopf-2" onClick={() => setLoesung(true)}>
              Lösung zeigen
            </button>
          )}
          <button className="knopf-2" disabled={!!laedt} onClick={() => ki("variante")}>
            {laedt === "variante" ? "Würfle Zahlen …" : "🎲 Neue Zahlen"}
          </button>
        </div>

        {(check || loesung) && (
          <div className="flex flex-col gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
            {!gespeichert ? (
              <>
                <p className="text-xs text-zinc-500">Wie lief&apos;s?{ergebnisBewertung ? " (Vorschlag der KI ist markiert)" : ""}</p>
                <div className="grid grid-cols-3 gap-2">
                  {(["falsch", "teilweise", "richtig"] as const).map((b) => (
                    <button
                      key={b}
                      onClick={() => speichern(b).then(weiter)}
                      className={`rounded-xl px-2 py-2.5 text-sm font-semibold ring-1 transition active:scale-[0.97] ${
                        { falsch: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30", teilweise: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30", richtig: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30" }[b]
                      } ${ergebnisBewertung === b ? "ring-2 ring-offset-1 dark:ring-offset-zinc-900" : ""}`}
                    >
                      {B_TEXT[b]} → weiter
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <button className="knopf self-start" onClick={weiter}>
                Nächste Aufgabe →
              </button>
            )}
          </div>
        )}

        <div className="-mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-zinc-100 pt-3 text-sm dark:border-zinc-800">
          {a.themaId && <StelleKnopf themaId={a.themaId} frage={a.aufgabe} antwort={a.ergebnis} />}
          <button className="text-zinc-500 hover:text-zinc-800 hover:underline dark:hover:text-zinc-200" onClick={weiter}>
            Überspringen →
          </button>
        </div>
      </div>
    </div>
  );
}
