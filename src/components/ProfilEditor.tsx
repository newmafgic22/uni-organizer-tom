"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { profilSpeichern } from "@/app/duell/spielActions";
import { RAHMEN, type Freischaltung, type Profil } from "@/lib/spiel";

type Auswahl = { emojis: Freischaltung[]; rahmen: Freischaltung[]; farben: Freischaltung[]; titel: Freischaltung[] };

/** Profil anpassen: nur Freigeschaltetes ist wählbar, Gesperrtes zeigt, wofür man es bekommt */
export function ProfilEditor({ name, start, auswahl, standardFarbe }: { name: string; start: Profil; auswahl: Auswahl; standardFarbe: string }) {
  const router = useRouter();
  const [p, setP] = useState<Profil>(start);
  const [status, setStatus] = useState<"" | "speichert" | "ok" | "fehler">("");
  const setze = (k: keyof Profil, w: string | null) => {
    setP((x) => ({ ...x, [k]: w }));
    setStatus("");
  };
  const speichern = async () => {
    setStatus("speichert");
    const r = await profilSpeichern(p).catch(() => ({ ok: false }));
    setStatus(r.ok ? "ok" : "fehler");
    if (r.ok) router.refresh();
  };
  const knopf = (aktiv: boolean, frei: boolean) =>
    `relative grid place-items-center rounded-xl border-2 transition ${aktiv ? "border-accent-500 bg-accent-50 dark:bg-accent-500/15" : "border-zinc-200 dark:border-zinc-700"} ${frei ? "hover:border-accent-300" : "cursor-not-allowed opacity-40 grayscale"}`;
  const schloss = (f: Freischaltung) => (f.frei ? undefined : `🔒 Freischalten: ${f.bedingung}`);

  return (
    <section className="karte flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="abschnitt">Profil anpassen</h2>
        <span className="flex items-center gap-3">
          <Avatar name={name} farbe={standardFarbe} groesse={44} profil={p} />
          <span className="text-sm">
            <b>{name}</b>
            {p.titel && <span className="block text-xs text-zinc-500">{p.titel}</span>}
          </span>
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Avatar</p>
        <div className="flex flex-wrap gap-2">
          <button className={`${knopf(!p.emoji, true)} h-11 w-11 text-sm font-bold`} onClick={() => setze("emoji", null)} title="Anfangsbuchstabe">
            {name[0]?.toUpperCase()}
          </button>
          {auswahl.emojis.map((f) => (
            <button key={f.id} disabled={!f.frei} title={schloss(f) ?? f.bedingung} className={`${knopf(p.emoji === f.wert, f.frei)} h-11 w-11 text-2xl`} onClick={() => setze("emoji", f.wert)}>
              {f.wert}
              {!f.frei && <span className="absolute -right-1 -bottom-1 text-[10px]">🔒</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Farbe</p>
        <div className="flex flex-wrap gap-2">
          {auswahl.farben.map((f) => (
            <button key={f.id} disabled={!f.frei} title={schloss(f) ?? f.name} className={`${knopf(p.farbe === f.wert || (!p.farbe && f.wert === standardFarbe), f.frei)} h-11 w-11`} onClick={() => setze("farbe", f.wert)}>
              <span className="h-7 w-7 rounded-full" style={{ background: f.wert }} />
              {!f.frei && <span className="absolute -right-1 -bottom-1 text-[10px]">🔒</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Rahmen</p>
        <div className="flex flex-wrap gap-2">
          {auswahl.rahmen.map((f) => {
            const stil = RAHMEN.find((r) => r.id === f.wert)?.stil ?? "transparent";
            return (
              <button key={f.id || "ohne"} disabled={!f.frei} title={schloss(f) ?? f.name} className={`${knopf((p.rahmen ?? "") === f.wert, f.frei)} flex h-auto flex-col gap-1 px-2 py-1.5`} onClick={() => setze("rahmen", f.wert || null)}>
                <span className="h-8 w-8 rounded-full p-[3px]" style={{ background: stil }}>
                  <span className="block h-full w-full rounded-full bg-zinc-300 dark:bg-zinc-600" />
                </span>
                <span className="text-[10px]">{f.name}</span>
                {!f.frei && <span className="absolute -right-1 -bottom-1 text-[10px]">🔒</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Titel unter deinem Namen</p>
        <div className="flex flex-wrap gap-1.5">
          <button className={`chip ${!p.titel ? "!bg-accent-100 !text-accent-800 dark:!bg-accent-500/20 dark:!text-accent-200" : ""}`} onClick={() => setze("titel", null)}>
            kein Titel
          </button>
          {auswahl.titel.map((f) => (
            <button
              key={f.id}
              disabled={!f.frei}
              title={schloss(f)}
              className={`chip ${p.titel === f.wert ? "!bg-accent-100 !text-accent-800 dark:!bg-accent-500/20 dark:!text-accent-200" : ""} ${f.frei ? "" : "cursor-not-allowed opacity-40"}`}
              onClick={() => setze("titel", f.wert)}
            >
              {f.frei ? f.name : `🔒 ${f.name}`}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="knopf" disabled={status === "speichert"} onClick={speichern}>
          {status === "speichert" ? "Speichert …" : "Speichern"}
        </button>
        {status === "ok" && <span className="text-sm text-emerald-600">✓ Gespeichert. Die anderen sehen es auch.</span>}
        {status === "fehler" && <span className="text-sm text-red-600">Hat nicht geklappt. Nochmal versuchen?</span>}
      </div>
      <p className="text-xs text-zinc-400">Gesperrtes 🔒 schaltest du mit Leveln, Abzeichen-Stufen und dem Saison-Pokal frei. Mit der Maus drüberfahren zeigt, wofür.</p>
    </section>
  );
}
