import Link from "next/link";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { ladeSpielstand } from "@/lib/spielDaten";
import { SAMMEL_FAECHER, SAMMEL_ITEMS, SELTENHEIT, album, type Seltenheit } from "@/lib/sammeln";

export const dynamic = "force-dynamic";

const KARTE: Record<Seltenheit, string> = {
  gewoehnlich: "from-slate-300 to-slate-500 dark:from-slate-600 dark:to-slate-800",
  selten: "from-sky-400 to-blue-700",
  episch: "from-fuchsia-400 to-purple-800",
  legendaer: "from-yellow-300 via-amber-500 to-orange-700",
};

export default async function AlbumSeite() {
  const { supabase, user } = await requireUser();
  if (!user) return null;
  const st = await ladeSpielstand(supabase, user.id);
  if (!st) return null;
  const meins = album(st.funde, user.id);
  const andere = st.mitglieder.filter((m) => !m.ich).map((m) => ({ m, a: album(st.funde, m.id) }));
  const gesamt = SAMMEL_ITEMS.length;

  return (
    <>
      <Nav />
      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:py-10">
        <Link href="/duell" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
          ← Duell & Rangliste
        </Link>
        <header className="karte flex flex-wrap items-center gap-4 !p-6">
          <span className="text-5xl">📒</span>
          <div className="min-w-0 flex-1">
            <h1 className="seitentitel">Sammelalbum</h1>
            <p className="mt-1 text-sm text-zinc-500">
              Bei jeder richtigen Antwort kannst du eine Karte aus dem Fach finden (4 %). Doppelte bringen Münzen: {Object.values(SELTENHEIT).map((s) => `${s.name} ${s.doppelt}`).join(" · ")} 🪙.
            </p>
          </div>
          <div className="flex flex-col items-end gap-1 text-sm">
            <span className="text-3xl font-black tabular-nums">
              {meins.size}/{gesamt}
            </span>
            {andere.map(({ m, a }) => (
              <span key={m.id} className="text-xs text-zinc-500">
                {m.name}: {a.size}/{gesamt}
              </span>
            ))}
          </div>
        </header>

        {SAMMEL_FAECHER.map((f) => {
          const items = SAMMEL_ITEMS.filter((x) => x.fach === f.key);
          const hat = items.filter((x) => meins.has(x.id)).length;
          return (
            <section key={f.key} className="flex flex-col gap-3">
              <div className="flex items-baseline gap-3">
                <h2 className="abschnitt">
                  {f.emoji} {f.name}
                </h2>
                <span className="text-sm text-zinc-500">
                  {hat}/{items.length}
                  {hat === items.length ? " · komplett! 🎉" : ""}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
                {items.map((it) => {
                  const n = meins.get(it.id) ?? 0;
                  const s = SELTENHEIT[it.seltenheit];
                  const fremd = andere.filter(({ a }) => a.has(it.id)).map(({ m }) => m.name);
                  return n ? (
                    <div key={it.id} className={`sammelkarte ${it.seltenheit} flex aspect-[5/7] flex-col rounded-2xl bg-gradient-to-br p-2 text-white shadow-md ${KARTE[it.seltenheit]}`} title={it.text}>
                      <span className="text-[9px] font-bold uppercase tracking-wider opacity-90">{s.name}</span>
                      <span className="grid flex-1 place-items-center text-5xl drop-shadow-md">{it.emoji}</span>
                      <span className="text-center text-xs leading-tight font-bold">{it.name}</span>
                      <span className="mt-0.5 text-center text-[10px] opacity-80">{n > 1 ? `×${n}` : " "}</span>
                    </div>
                  ) : (
                    <div key={it.id} className="flex aspect-[5/7] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-zinc-300 p-2 text-center text-zinc-400 dark:border-zinc-700" title={`${s.name}${fremd.length ? ` · ${fremd.join(", ")} hat sie schon` : ""}`}>
                      <span className="text-3xl opacity-40">❔</span>
                      <span className="text-[10px] font-semibold uppercase" style={{ color: s.farbe }}>
                        {s.name}
                      </span>
                      {fremd.length > 0 && <span className="text-[10px]">{fremd.join(", ")} hat sie</span>}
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
