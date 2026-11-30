"use client";
import { useEffect, useState } from "react";
import { frageMelden, stelleFinden } from "@/app/lernen/actions";

type Stelle = Awaited<ReturnType<typeof stelleFinden>>;

/** "Wo steht das?": zeigt den passenden Abschnitt der Zusammenfassung in einem Blatt über der Frage */
export function StelleKnopf({ themaId, frage, antwort, abschnitt }: { themaId: string; frage: string; antwort: string; abschnitt?: string }) {
  const [offen, setOffen] = useState(false);
  const [stelle, setStelle] = useState<Stelle | undefined>(undefined);
  const [laedt, setLaedt] = useState(false);
  // neue Frage → alte Stelle vergessen
  useEffect(() => setStelle(undefined), [frage, themaId]);
  async function oeffnen() {
    setOffen(true);
    if (stelle !== undefined) return;
    setLaedt(true);
    try {
      setStelle(await stelleFinden(themaId, frage, antwort, abschnitt));
    } catch {
      setStelle(null);
    }
    setLaedt(false);
  }
  return (
    <>
      <button type="button" onClick={oeffnen} className="font-medium text-accent-600 hover:underline dark:text-accent-400">
        📖 Wo steht das?
      </button>
      {offen && (
        <Blatt onClose={() => setOffen(false)} titel={stelle?.abschnitt ?? "Wo steht das?"} unter={stelle?.titel}>
          {laedt ? (
            <div className="flex animate-pulse flex-col gap-2" aria-busy>
              <div className="h-4 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
              <div className="h-4 w-full rounded bg-zinc-200 dark:bg-zinc-800" />
              <div className="h-4 w-5/6 rounded bg-zinc-200 dark:bg-zinc-800" />
            </div>
          ) : stelle?.html ? (
            <article className="prosa text-[0.95rem]" dangerouslySetInnerHTML={{ __html: stelle.html }} />
          ) : (
            <p className="text-sm text-zinc-500">Keine passende Stelle gefunden. Die ganze Zusammenfassung hilft bestimmt.</p>
          )}
          {stelle && (
            <a href={stelle.link} target="_blank" className="knopf-2 mt-4 self-start !py-1.5">
              Ganze Zusammenfassung öffnen ↗
            </a>
          )}
        </Blatt>
      )}
    </>
  );
}

/** "Frage ist falsch oder unklar" melden */
export function MeldenKnopf({ themaId, art, nr }: { themaId: string; art: "katalog" | "aufgabe"; nr: number }) {
  const [offen, setOffen] = useState(false);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"" | "senden" | "ok" | "fehler">("");
  useEffect(() => (setStatus(""), setText("")), [themaId, nr]);
  if (status === "ok") return <span className="text-zinc-500">✓ Gemeldet, wird beim nächsten Lernlauf geprüft</span>;
  return (
    <>
      <button type="button" onClick={() => setOffen(true)} className="text-zinc-500 hover:text-zinc-800 hover:underline dark:hover:text-zinc-200">
        ⚑ Frage falsch oder unklar?
      </button>
      {offen && (
        <Blatt onClose={() => setOffen(false)} titel="Frage melden" unter="Claude prüft die Frage beim nächsten Lernlauf und korrigiert sie.">
          <form
            className="flex flex-col gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setStatus("senden");
              const r = await frageMelden(themaId, art, nr, text).catch(() => ({ ok: false }));
              setStatus(r.ok ? "ok" : "fehler");
              if (r.ok) setOffen(false);
            }}
          >
            <div className="flex flex-wrap gap-2">
              {["Antwort ist falsch", "Frage ist unklar", "Passt nicht zur Vorlesung", "Formel kaputt"].map((v) => (
                <button key={v} type="button" className="chip !py-1 hover:!bg-zinc-200 dark:hover:!bg-zinc-700" onClick={() => setText((t) => (t ? `${t}; ${v}` : v))}>
                  {v}
                </button>
              ))}
            </div>
            <textarea
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={3}
              placeholder="Was stimmt nicht? (optional)"
              className="w-full rounded-xl border border-zinc-300 bg-white p-3 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
            {status === "fehler" && <p className="text-sm text-red-600">Hat nicht geklappt. Internet da?</p>}
            <button className="knopf self-start" disabled={status === "senden"}>
              {status === "senden" ? "Sende …" : "Melden"}
            </button>
          </form>
        </Blatt>
      )}
    </>
  );
}

/** Blatt von unten (Handy/iPad) bzw. Fenster in der Mitte (PC); Esc oder Klick daneben schließt */
export function Blatt({ titel, unter, onClose, children }: { titel: string; unter?: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    const vorher = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", esc);
      document.body.style.overflow = vorher;
    };
  }, [onClose]);
  return (
    <div data-blatt-offen className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[2px] sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className="blatt-rein flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-zinc-100 px-5 pb-3 pt-4 dark:border-zinc-800">
          <div className="min-w-0">
            <p className="font-semibold leading-snug">{titel}</p>
            {unter && <p className="mt-0.5 truncate text-xs text-zinc-500">{unter}</p>}
          </div>
          <button type="button" onClick={onClose} className="-mr-1 rounded-full p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Schließen">
            <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="flex flex-col overflow-y-auto overscroll-contain px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  );
}
