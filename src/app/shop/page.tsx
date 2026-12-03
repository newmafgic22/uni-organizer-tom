import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Avatar, NamensText, PERSONEN_FARBEN } from "@/components/Avatar";
import { ShopKnopf } from "@/components/ShopKnopf";
import { requireUser } from "@/lib/supabase/server";
import { ladeSpielstand } from "@/lib/spielDaten";
import { ARTIKEL, KATEGORIEN, START_MUENZEN, XP_JE_MUENZE, besitzt, kaufbar, vorrat, type Artikel } from "@/lib/shop";
import { profilBereinigen } from "@/lib/spiel";

export const dynamic = "force-dynamic";

const THEME_FARBEN: Record<string, string[]> = {
  neon: ["#d946ef", "#22d3ee", "#0b0614"],
  schloss: ["#1e3a8a", "#dc2626", "#eff6ff"],
  wald: ["#059669", "#a7f3d0", "#064e3b"],
  sonne: ["#ea580c", "#fdba74", "#7c2d12"],
};

export default async function ShopSeite() {
  const { supabase, user } = await requireUser();
  if (!user) return null;
  const st = await ladeSpielstand(supabase, user.id);
  if (!st) {
    return (
      <>
        <Nav />
        <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10">
          <p className="karte text-sm text-zinc-500">Shop konnte gerade nicht geladen werden. Gleich nochmal versuchen.</p>
        </main>
      </>
    );
  }
  const k = st.konten.get(user.id)!;
  const idx = Math.max(0, st.mitglieder.findIndex((m) => m.id === user.id));
  const ich = st.mitglieder[idx];
  const farbe = PERSONEN_FARBEN[idx % PERSONEN_FARBEN.length];
  const profil = st.profile.get(user.id) ?? {};
  const p = st.plaetze.find((x) => x.mitglied.id === user.id);
  const gekauft = st.kaeufe.filter((x) => x.user_id === user.id).map((x) => x.artikel);
  const aktiv = profilBereinigen(profil, { level: st.level.get(user.id)?.level ?? 1, abzeichen: p?.abzeichen ?? [], pokale: st.pokale.get(user.id)?.length ?? 0, gekauft });
  const bossZiele = st.bosse.filter((b) => !b.stand.besiegt).map((b) => ({ id: b.fach.id, name: `${b.emoji} ${b.name} (${b.fach.name})` }));
  const andere = st.mitglieder.filter((m) => !m.ich);

  const vorschau = (a: Artikel) => {
    switch (a.kategorie) {
      case "rahmen":
        return <Avatar name={ich.name} farbe={farbe} groesse={52} profil={{ ...aktiv, rahmen: a.id, animation: null }} />;
      case "hintergrund":
        return <span className="block h-14 w-full rounded-xl" style={{ background: a.wert }} />;
      case "animation":
        return <Avatar name={ich.name} farbe={farbe} groesse={52} profil={{ ...aktiv, animation: a.id }} />;
      case "namensfarbe":
        return <NamensText name={ich.name} profil={{ namensfarbe: a.id }} className="text-2xl font-black" />;
      case "theme":
        return (
          <span className="flex gap-1.5">
            {(THEME_FARBEN[a.wert ?? ""] ?? []).map((c) => (
              <span key={c} className="h-9 w-9 rounded-full ring-2 ring-white dark:ring-zinc-900" style={{ background: c }} />
            ))}
          </span>
        );
      case "titel":
        return <span className="chip !text-sm">{a.wert}</span>;
      case "sticker":
        return <span className="text-3xl tracking-widest">{a.text}</span>;
      default:
        return <span className="text-5xl">{a.emoji}</span>;
    }
  };

  return (
    <>
      <Nav />
      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
        <Link href="/duell" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
          ← Duell & Rangliste
        </Link>
        <header className="karte relative flex flex-wrap items-center gap-5 overflow-hidden !p-6">
          <span className="pointer-events-none absolute -top-8 -right-4 text-9xl opacity-10">🪙</span>
          <div className="min-w-0 flex-1">
            <h1 className="seitentitel">Münzen-Shop</h1>
            <p className="mt-1 text-sm text-zinc-500">
              Jede {XP_JE_MUENZE}. XP gibt eine Münze. Dazu kommen Wettgewinne aus Quizduellen. Alles Kosmetische siehst du danach unter{" "}
              <Link href="/profil" className="font-medium text-accent-600 hover:underline dark:text-accent-400">
                Profil anpassen
              </Link>
              .
            </p>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-4xl font-black tabular-nums text-amber-500">{k.frei.toLocaleString("de-DE")} 🪙</span>
            <span className="text-xs text-zinc-500">frei zum Ausgeben</span>
          </div>
          <div className="flex w-full flex-wrap gap-2 text-xs">
            <span className="chip">
              {START_MUENZEN} Start + {(k.verdient - START_MUENZEN).toLocaleString("de-DE")} aus XP
            </span>
            {k.geschenkt > 0 && <span className="chip">+{k.geschenkt} aus Tagesbox & Funden</span>}
            {k.wetten !== 0 && <span className="chip">{k.wetten > 0 ? `+${k.wetten}` : k.wetten} aus Wetten</span>}
            {k.ausgegeben > 0 && <span className="chip">−{k.ausgegeben} ausgegeben</span>}
            {k.reserviert > 0 && <span className="chip">{k.reserviert} im Einsatz (laufende Duelle)</span>}
            {andere.map((m) => (
              <span key={m.id} className="chip ml-auto">
                {m.name}: {(st.konten.get(m.id)?.frei ?? 0).toLocaleString("de-DE")} 🪙
              </span>
            ))}
          </div>
        </header>

        {KATEGORIEN.map((kat) => {
          // Event-Sachen nach dem Event nur zeigen, wenn man sie hat
          const liste = ARTIKEL.filter((a) => a.kategorie === kat.id && (!a.saison || kaufbar(a, st.heute) || besitzt(st.kaeufe, user.id, a.id)));
          return (
            <section key={kat.id} className="flex flex-col gap-3">
              <div>
                <h2 className="abschnitt">{kat.titel}</h2>
                <p className="mt-0.5 text-sm text-zinc-500">{kat.text}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {liste.map((a) => {
                  const hat = !a.verbrauch && besitzt(st.kaeufe, user.id, a.id);
                  const vor = a.kategorie === "joker" ? vorrat(st.kaeufe, user.id, a.id) : 0;
                  const keinBoss = a.kategorie === "boss" && !bossZiele.length;
                  const lvl = st.level.get(user.id)?.level ?? 1;
                  const geschenkt = !!a.meilenstein && lvl >= a.meilenstein;
                  return (
                    <div key={a.id} className={`karte flex flex-col gap-3 !p-4 ${hat ? "ring-2 ring-emerald-400/60" : ""}`}>
                      <div className="grid min-h-16 place-items-center">{vorschau(a)}</div>
                      <div className="flex-1">
                        <p className="font-semibold">
                          {a.kategorie === "titel" ? a.name : `${a.emoji} ${a.name}`}
                          {vor > 0 && <span className="chip ml-2 !text-[11px]">{vor}× im Vorrat</span>}
                        </p>
                        {a.kategorie !== "sticker" && <p className="text-xs text-zinc-500">{a.text}</p>}
                        {a.kategorie === "sticker" && <p className="text-xs text-zinc-500">{(a.wert ?? "").split(";").map((s) => s.split("|")[1]).join(" · ")}</p>}
                      </div>
                      {a.saison && !hat && <span className="chip self-start !bg-red-100 !text-red-700 dark:!bg-red-500/20 dark:!text-red-300">🎄 nur bis {a.saison.bis.slice(8)}.{a.saison.bis.slice(5, 7)}.</span>}
                      {hat || geschenkt ? (
                        <Link href={["sticker"].includes(a.kategorie) ? "/duell" : "/profil"} className="knopf-2 w-full">
                          {hat ? "✓ Gekauft" : "✓ Geschenkt"} · {a.kategorie === "sticker" ? "beim Anstupsen" : "im Profil anlegen"}
                        </Link>
                      ) : a.exklusiv ? (
                        <p className="rounded-xl bg-fuchsia-50 px-3 py-2 text-center text-xs font-medium text-fuchsia-700 dark:bg-fuchsia-500/10 dark:text-fuchsia-300">🎰 Nur aus der Tagesbox</p>
                      ) : a.expedition ? (
                        <p className="rounded-xl bg-indigo-50 px-3 py-2 text-center text-xs font-medium text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">🧭 Team-Expedition: Etappe {a.expedition}</p>
                      ) : a.meilenstein ? (
                        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-center text-xs font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">🎖️ Geschenk ab Level {a.meilenstein}</p>
                      ) : !kaufbar(a, st.heute) ? (
                        <p className="text-xs text-zinc-400">Event vorbei.</p>
                      ) : keinBoss ? (
                        <p className="text-xs text-zinc-400">Gerade kein Boss aktiv.</p>
                      ) : (
                        <ShopKnopf
                          id={a.id}
                          preis={a.preis}
                          frei={k.frei}
                          ziele={a.kategorie === "boss" ? bossZiele : undefined}
                          text={a.kategorie === "schutz" ? "Gestern retten" : a.kategorie === "boss" ? "Werfen" : undefined}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>
    </>
  );
}
