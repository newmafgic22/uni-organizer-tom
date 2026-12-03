"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { noteEintragen, noteLoeschen, notenTeilen } from "@/app/duell/spielActions";

/** Note von Hand eintragen (Fach, Note, ECTS) */
export function NotenEingabe() {
  const router = useRouter();
  const [titel, setTitel] = useState("");
  const [note, setNote] = useState("");
  const [ects, setEcts] = useState("");
  const [fehler, setFehler] = useState<string | null>(null);
  const [sendet, setSendet] = useState(false);
  const zahl = (s: string) => Number(s.replace(",", "."));
  const speichern = async () => {
    setSendet(true);
    const r = await noteEintragen(titel, zahl(note), zahl(ects)).catch(() => ({ ok: false, fehler: "Hat nicht geklappt." }));
    setSendet(false);
    if (!r.ok) return setFehler(r.fehler ?? "Hat nicht geklappt.");
    setTitel("");
    setNote("");
    setEcts("");
    setFehler(null);
    router.refresh();
  };
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Note eintragen</p>
      <div className="flex flex-wrap gap-2">
        <input className="eingabe min-w-40 flex-1" placeholder="Fach, z. B. Finanzmathematik" value={titel} onChange={(e) => setTitel(e.target.value)} maxLength={120} />
        <input className="eingabe w-24" placeholder="Note" inputMode="decimal" value={note} onChange={(e) => setNote(e.target.value)} />
        <input className="eingabe w-24" placeholder="ECTS" inputMode="decimal" value={ects} onChange={(e) => setEcts(e.target.value)} />
        <button className="knopf" disabled={sendet || !titel.trim() || !note || !ects} onClick={speichern}>
          Hinzufügen
        </button>
      </div>
      {fehler && <p className="text-sm text-red-600">{fehler}</p>}
      <p className="text-xs text-zinc-400">Nur für Fächer, die nicht schon aus Portal2 kommen. Deine Noten sieht niemand außer dir.</p>
    </div>
  );
}

export function NoteLoeschen({ id }: { id: string }) {
  const router = useRouter();
  return (
    <button
      className="ml-2 text-xs text-zinc-400 hover:text-red-600"
      title="Eintrag entfernen"
      onClick={async () => {
        await noteLoeschen(id).catch(() => {});
        router.refresh();
      }}
    >
      ✕
    </button>
  );
}

/** Schalter: Noten für die anderen in der Lerngruppe sichtbar (Notenvergleich im Duell-Bereich) */
export function NotenTeilen({ an, namen }: { an: boolean; namen: string }) {
  const router = useRouter();
  const [wert, setWert] = useState(an);
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
      <input
        type="checkbox"
        className="h-4 w-4 accent-[var(--color-accent-500)]"
        checked={wert}
        onChange={async (e) => {
          setWert(e.target.checked);
          await notenTeilen(e.target.checked).catch(() => {});
          router.refresh();
        }}
      />
      {namen} darf meine Noten sehen
    </label>
  );
}
