"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Avatar, NamensText } from "@/components/Avatar";
import { themeSetzen } from "@/components/ErfolgHinweise";
import { profilSpeichern } from "@/app/duell/spielActions";
import { ARTIKEL } from "@/lib/shop";
import { rahmenStil, shopWert, type Freischaltung, type Profil } from "@/lib/spiel";

type Auswahl = {
  emojis: Freischaltung[];
  rahmen: Freischaltung[];
  farben: Freischaltung[];
  titel: Freischaltung[];
  hintergruende: Freischaltung[];
  animationen: Freischaltung[];
  namensfarben: Freischaltung[];
  themes: Freischaltung[];
};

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
    if (r.ok) {
      themeSetzen(shopWert(p.theme));
      try {
        sessionStorage.removeItem("spiel-stand-v1");
      } catch {}
      router.refresh();
    }
  };
  const knopf = (aktiv: boolean, frei: boolean) =>
    `relative grid place-items-center rounded-xl border-2 transition ${aktiv ? "border-accent-500 bg-accent-50 dark:bg-accent-500/15" : "border-zinc-200 dark:border-zinc-700"} ${frei ? "hover:border-accent-300" : "cursor-not-allowed opacity-40 grayscale"}`;
  const schloss = (f: Freischaltung) => (f.frei ? undefined : `🔒 Freischalten: ${f.bedingung}`);

  return (
    <section className="karte flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="abschnitt">Profil anpassen</h2>
        <span className="flex items-center gap-3 rounded-2xl px-3 py-2" style={{ background: shopWert(p.hintergrund) ?? undefined }}>
          <Avatar name={name} farbe={standardFarbe} groesse={44} profil={p} />
          <span className={`text-sm ${p.hintergrund ? "rounded-lg bg-white/85 px-2 py-0.5 dark:bg-zinc-900/85" : ""}`}>
            <b>
              <NamensText name={name} profil={p} />
            </b>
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
            const stil = rahmenStil(f.wert) ?? "transparent";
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

      <ShopReihe titel="Avatar-Animation" liste={auswahl.animationen} wert={p.animation} setze={(w) => setze("animation", w)} knopf={knopf} schloss={schloss}>
        {(f) => <span className={`${shopWert(f.wert) ?? ""} grid h-8 w-8 place-items-center rounded-full text-white`} style={{ background: p.farbe || standardFarbe }}>{p.emoji || name[0]?.toUpperCase()}</span>}
      </ShopReihe>
      <ShopReihe titel="Namensfarbe" liste={auswahl.namensfarben} wert={p.namensfarbe} setze={(w) => setze("namensfarbe", w)} knopf={knopf} schloss={schloss}>
        {(f) => <span className="name-verlauf text-sm font-bold" style={{ backgroundImage: shopWert(f.wert) ?? undefined }}>{name}</span>}
      </ShopReihe>
      <ShopReihe titel="Profil-Hintergrund" liste={auswahl.hintergruende} wert={p.hintergrund} setze={(w) => setze("hintergrund", w)} knopf={knopf} schloss={schloss}>
        {(f) => <span className="h-8 w-14 rounded-lg" style={{ background: shopWert(f.wert) ?? undefined }} />}
      </ShopReihe>
      <ShopReihe titel="App-Theme (nur bei dir)" liste={auswahl.themes} wert={p.theme} setze={(w) => setze("theme", w)} knopf={knopf} schloss={schloss}>
        {(f) => <span className="text-2xl">{SHOP_EMOJI[f.id]}</span>}
      </ShopReihe>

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
      <p className="text-xs text-zinc-400">
        Gesperrtes 🔒 schaltest du mit Leveln, Abzeichen-Stufen und dem Saison-Pokal frei oder kaufst es im{" "}
        <Link href="/shop" className="font-medium text-accent-600 hover:underline dark:text-accent-400">
          🪙 Münzen-Shop
        </Link>
        . Mit der Maus drüberfahren zeigt, wofür.
      </p>
    </section>
  );
}

const SHOP_EMOJI: Record<string, string> = Object.fromEntries(ARTIKEL.map((a) => [a.id, a.emoji]));

/** Eine Reihe Shop-Sachen: „Ohne“ + alle Artikel der Kategorie (gesperrt, wenn nicht gekauft) */
function ShopReihe({
  titel,
  liste,
  wert,
  setze,
  knopf,
  schloss,
  children,
}: {
  titel: string;
  liste: Freischaltung[];
  wert?: string | null;
  setze: (w: string | null) => void;
  knopf: (aktiv: boolean, frei: boolean) => string;
  schloss: (f: Freischaltung) => string | undefined;
  children: (f: Freischaltung) => React.ReactNode;
}) {
  if (!liste.length) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">{titel}</p>
      <div className="flex flex-wrap gap-2">
        <button className={`${knopf(!wert, true)} flex h-auto min-h-14 flex-col gap-1 px-3 py-1.5 text-xs`} onClick={() => setze(null)}>
          Ohne
        </button>
        {liste.map((f) => (
          <button key={f.id} disabled={!f.frei} title={schloss(f) ?? f.name} className={`${knopf(wert === f.wert, f.frei)} flex h-auto min-h-14 flex-col gap-1 px-2 py-1.5`} onClick={() => setze(f.wert)}>
            {children(f)}
            <span className="text-[10px]">{f.name}</span>
            {!f.frei && <span className="absolute -right-1 -bottom-1 text-[10px]">🔒</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
