"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { eigeneLoeschen, eigeneSpeichern } from "@/app/lernen/karteikarten/actions";

export type EigeneZeile = { id: string; mein: boolean; autor: string; courseId: string | null; vorne: string; hinten: string; vorneHtml: string; hintenHtml: string };
export type FachWahl = { id: string; name: string; farbe: string };

/** Eigene Karteikarten schreiben, ändern, löschen. Karten der anderen sieht man, ändern kann sie nur, wer sie geschrieben hat. */
export function EigeneKarten({ karten, faecher, startFach }: { karten: EigeneZeile[]; faecher: FachWahl[]; startFach: string | null }) {
  const router = useRouter();
  const [fach, setFach] = useState(startFach ?? "");
  const [vorne, setVorne] = useState("");
  const [hinten, setHinten] = useState("");
  const [bearbeite, setBearbeite] = useState<string | null>(null);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, start] = useTransition();
  const [filter, setFilter] = useState(startFach ?? "");

  const speichern = () =>
    start(async () => {
      const r = await eigeneSpeichern(bearbeite, fach || null, vorne, hinten);
      if ("fehler" in r && r.fehler) return setMeldung({ ok: false, text: r.fehler });
      setMeldung({ ok: true, text: bearbeite ? "Karte geändert." : "Karte gespeichert. Gleich die nächste?" });
      setVorne("");
      setHinten("");
      setBearbeite(null);
      router.refresh();
      document.getElementById("karte-vorne")?.focus();
    });
  const loeschen = (id: string) =>
    start(async () => {
      const r = await eigeneLoeschen(id);
      if ("fehler" in r && r.fehler) return setMeldung({ ok: false, text: r.fehler });
      if (bearbeite === id) {
        setBearbeite(null);
        setVorne("");
        setHinten("");
      }
      router.refresh();
    });
  const aendern = (k: EigeneZeile) => {
    setBearbeite(k.id);
    setVorne(k.vorne);
    setHinten(k.hinten);
    setFach(k.courseId ?? "");
    setMeldung(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const name = new Map(faecher.map((f) => [f.id, f]));
  const liste = karten.filter((k) => !filter || k.courseId === filter);

  return (
    <div className="flex flex-col gap-4">
      <form
        className="karte flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          speichern();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            speichern();
          }
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">{bearbeite ? "Karte ändern" : "Neue Karte"}</h2>
          <select className="eingabe !w-auto !py-1.5 text-sm" value={fach} onChange={(e) => setFach(e.target.value)} aria-label="Fach">
            <option value="">ohne Fach</option>
            {faecher.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-500">Vorderseite (Frage oder Begriff)</span>
          <textarea id="karte-vorne" className="eingabe min-h-[4.5rem]" value={vorne} onChange={(e) => setVorne(e.target.value)} maxLength={2000} placeholder="z. B. Was besagt das Gesetz der Nachfrage?" required />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-500">Rückseite (Antwort)</span>
          <textarea className="eingabe min-h-[6rem]" value={hinten} onChange={(e) => setHinten(e.target.value)} maxLength={4000} placeholder="z. B. Steigt der Preis, sinkt die nachgefragte Menge (ceteris paribus)." required />
        </label>
        <p className="text-xs text-zinc-400">Tipp: **fett**, *kursiv* und Formeln mit $…$ gehen auch. Strg + Enter speichert. Fynn bzw. Tom sieht deine Karten auch.</p>
        <div className="flex flex-wrap items-center gap-2">
          <button className="knopf" disabled={laeuft || !vorne.trim() || !hinten.trim()}>
            {laeuft ? "Speichert …" : bearbeite ? "Änderung speichern" : "Karte speichern"}
          </button>
          {bearbeite && (
            <button type="button" className="knopf-2" onClick={() => (setBearbeite(null), setVorne(""), setHinten(""))}>
              Abbrechen
            </button>
          )}
          {meldung && <span className={`text-sm ${meldung.ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-600"}`}>{meldung.text}</span>}
        </div>
      </form>

      {karten.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="abschnitt mr-1">Alle eigenen Karten</span>
          <select className="eingabe !w-auto !py-1 text-sm" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Nach Fach filtern">
            <option value="">alle Fächer ({karten.length})</option>
            {faecher.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({karten.filter((k) => k.courseId === f.id).length})
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {liste.map((k) => {
          const f = k.courseId ? name.get(k.courseId) : undefined;
          return (
            <div key={k.id} className="karte !p-4 flex flex-col gap-2 border-t-4" style={{ borderTopColor: f?.farbe ?? "#6366f1" }}>
              <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                <span>
                  {f ? <b style={{ color: f.farbe }}>{f.name}</b> : "ohne Fach"} · {k.mein ? "deine Karte" : `von ${k.autor}`}
                </span>
                {k.mein && (
                  <span className="flex gap-2">
                    <button className="hover:text-accent-600" onClick={() => aendern(k)}>
                      Ändern
                    </button>
                    <button
                      className="hover:text-red-600"
                      onClick={() => {
                        if (window.confirm("Karte wirklich löschen?")) loeschen(k.id);
                      }}
                    >
                      Löschen
                    </button>
                  </span>
                )}
              </div>
              <div className="prosa font-medium" dangerouslySetInnerHTML={{ __html: k.vorneHtml }} />
              <div className="prosa border-t border-zinc-100 pt-2 text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-300" dangerouslySetInnerHTML={{ __html: k.hintenHtml }} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
