"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { duellAnlegen, type DuellEinstellung } from "@/app/duell/actions";
import type { DuellFrage } from "@/lib/duell";

export type KursWahl = { id: string; name: string; farbe: string; themen: { id: string; titel: string; fragen: number }[] };

const chip = (aktiv: boolean) =>
  `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${aktiv ? "bg-accent-600 text-white dark:bg-accent-500" : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-700 dark:hover:bg-zinc-800"}`;

export function DuellStarten({ gegner, kurse, offen: start = false, muenzen = 0 }: { gegner: { id: string; name: string }[]; kurse: KursWahl[]; offen?: boolean; muenzen?: number }) {
  const router = useRouter();
  const [offen, setOffen] = useState(start);
  const [gegen, setGegen] = useState(gegner[0]?.id ?? "");
  const [modus, setModus] = useState<"live" | "async">("live");
  const [art, setArt] = useState<"alle" | "kurs" | "themen">("alle");
  const [kurs, setKurs] = useState(kurse[0]?.id ?? "");
  const [themen, setThemen] = useState<string[]>([]);
  const [anzahl, setAnzahl] = useState(10);
  const [sekunden, setSekunden] = useState(30);
  const [nurMc, setNurMc] = useState(false);
  const [fragenArt, setFragenArt] = useState<"zufall" | "luecken">("zufall");
  const [einsatz, setEinsatz] = useState(0);
  const [wette, setWette] = useState("");
  const [fehler, setFehler] = useState("");
  const [laeuft, starten] = useTransition();

  const verfuegbar = useMemo(() => {
    const liste = art === "alle" ? kurse.flatMap((k) => k.themen) : art === "kurs" ? (kurse.find((k) => k.id === kurs)?.themen ?? []) : kurse.flatMap((k) => k.themen).filter((t) => themen.includes(t.id));
    return liste.reduce((s, t) => s + t.fragen, 0);
  }, [art, kurse, kurs, themen]);

  if (!gegner.length) return null;
  if (!offen)
    return (
      <button className="knopf !py-3 text-base" onClick={() => setOffen(true)}>
        ⚔️ Neues Quizduell
      </button>
    );

  const los = () => {
    setFehler("");
    const e: DuellEinstellung = {
      gegen,
      modus,
      auswahl: art === "alle" ? { art } : art === "kurs" ? { art, kurs } : { art, themen },
      anzahl,
      sekunden,
      nurMc,
      fragenArt,
      einsatz,
      wette: wette.trim() || undefined,
    };
    starten(async () => {
      const r = await duellAnlegen(e);
      if (r.id) router.push(`/duell/${r.id}`);
      else setFehler(r.fehler ?? "Hat nicht geklappt");
    });
  };

  return (
    <div className="karte karte-rein flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">⚔️ Neues Quizduell</h2>
        <button className="text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200" onClick={() => setOffen(false)}>
          Schließen
        </button>
      </div>

      {gegner.length > 1 && (
        <Zeile titel="Gegen">
          {gegner.map((g) => (
            <button key={g.id} className={chip(gegen === g.id)} onClick={() => setGegen(g.id)}>
              {g.name}
            </button>
          ))}
        </Zeile>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        {(
          [
            ["live", "📺 Live wie Quizshow", "Ihr spielt gleichzeitig, gleiche Frage, Timer. Schneller richtig = Bonus."],
            ["async", "📨 Herausforderung", `Du spielst jetzt, ${gegner.find((g) => g.id === gegen)?.name ?? "dein Gegner"} später dieselben Fragen.`],
          ] as const
        ).map(([m, titel, text]) => (
          <button
            key={m}
            onClick={() => setModus(m)}
            className={`rounded-xl border-2 p-3 text-left transition-colors ${modus === m ? "border-accent-500 bg-accent-50 dark:bg-accent-500/10" : "border-zinc-200 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800/60"}`}
          >
            <span className="block font-semibold">{titel}</span>
            <span className="mt-0.5 block text-sm text-zinc-500">{text}</span>
          </button>
        ))}
      </div>

      <Zeile titel="Fragen aus">
        <button className={chip(art === "alle")} onClick={() => setArt("alle")}>
          Allen Fächern
        </button>
        <button className={chip(art === "kurs")} onClick={() => setArt("kurs")}>
          Einem Fach
        </button>
        <button className={chip(art === "themen")} onClick={() => setArt("themen")}>
          Bestimmten Themen
        </button>
      </Zeile>

      {art === "kurs" && (
        <div className="flex flex-wrap gap-2">
          {kurse.map((k) => (
            <button key={k.id} className={chip(kurs === k.id)} onClick={() => setKurs(k.id)}>
              <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: k.farbe }} />
              {k.name}
            </button>
          ))}
        </div>
      )}

      {art === "themen" && (
        <div className="flex max-h-72 flex-col gap-3 overflow-y-auto rounded-xl border border-zinc-200 p-3 dark:border-zinc-700">
          {kurse.map((k) => (
            <div key={k.id}>
              <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                <span className="inline-block h-2 w-2 rounded-full" style={{ background: k.farbe }} />
                {k.name}
              </p>
              <div className="flex flex-col">
                {k.themen.map((t) => (
                  <label key={t.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800/60">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-accent-600"
                      checked={themen.includes(t.id)}
                      onChange={() => setThemen((x) => (x.includes(t.id) ? x.filter((y) => y !== t.id) : [...x, t.id]))}
                    />
                    <span className="min-w-0 flex-1 truncate">{t.titel}</span>
                    <span className="text-xs text-zinc-400">{t.fragen}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Zeile titel="Fragen">
        {[5, 10, 15, 20].map((n) => (
          <button key={n} className={chip(anzahl === n)} onClick={() => setAnzahl(n)}>
            {n}
          </button>
        ))}
      </Zeile>
      <Zeile titel="Zeit pro Frage">
        {[20, 30, 45, 60, 90].map((n) => (
          <button key={n} className={chip(sekunden === n)} onClick={() => setSekunden(n)}>
            {n} s
          </button>
        ))}
      </Zeile>
      <Zeile titel="Welche Fragen">
        <button className={chip(fragenArt === "zufall")} onClick={() => setFragenArt("zufall")}>
          🎲 Zufällig
        </button>
        <button className={chip(fragenArt === "luecken")} onClick={() => setFragenArt("luecken")} title="Fragen, die keiner von euch zuletzt gewusst hat">
          🕳️ Gemeinsame Lücken
        </button>
        <button className={chip(nurMc)} onClick={() => setNurMc(!nurMc)}>
          Nur Multiple Choice
        </button>
      </Zeile>
      <p className="text-xs text-zinc-500">
        {verfuegbar} Fragen{nurMc ? " (davon nur die Multiple-Choice-Fragen)" : ""}. Multiple Choice wird automatisch gewertet (plus Tempo-Bonus), offene Fragen schätzt jeder nach dem Aufdecken selbst ein.
      </p>
      <Zeile titel={`Wette (du hast ${muenzen} 🪙 frei)`}>
        {[0, 10, 25, 50, 100].map((n) => (
          <button key={n} className={chip(einsatz === n)} disabled={n > muenzen} onClick={() => setEinsatz(n)}>
            {n ? `${n} 🪙` : "Ohne"}
          </button>
        ))}
      </Zeile>
      <input
        className="eingabe"
        maxLength={80}
        placeholder="Echter Einsatz (optional), z. B. ein Kaffee"
        value={wette}
        onChange={(e) => setWette(e.target.value)}
      />
      {(einsatz > 0 || wette.trim()) && (
        <p className="text-xs text-zinc-500">
          {einsatz > 0 && `Beide setzen ${einsatz} Münzen, der Sieger gewinnt die ${einsatz} des anderen. Bei Gleichstand behält jeder seine. `}
          {wette.trim() && `Wer verliert, schuldet: ${wette.trim()}.`}
        </p>
      )}
      {fehler && <p className="text-sm text-red-600">{fehler}</p>}
      <button className="knopf !py-3 text-base" disabled={laeuft || !verfuegbar || (art === "themen" && !themen.length)} onClick={los}>
        {laeuft ? "Fragen werden gemischt …" : modus === "live" ? "Live-Duell starten" : "Herausforderung starten"}
      </button>
    </div>
  );
}

function Zeile({ titel, children }: { titel: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{titel}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/** "Stärken-Duell": feste Fragen (z. B. die, die ich weiß und der andere nicht) */
export function FragenDuellKnopf({ gegen, fragen, text }: { gegen: string; fragen: DuellFrage[]; text: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  return (
    <button
      className="knopf-2"
      disabled={laeuft || !fragen.length}
      onClick={() =>
        starten(async () => {
          const r = await duellAnlegen({ gegen, modus: "async", auswahl: { art: "themen", themen: [...new Set(fragen.map((f) => f.t))] }, anzahl: fragen.length, sekunden: 45, nurMc: false, fragenArt: "zufall", fragen });
          if (r.id) router.push(`/duell/${r.id}`);
        })
      }
    >
      {laeuft ? "…" : text}
    </button>
  );
}
