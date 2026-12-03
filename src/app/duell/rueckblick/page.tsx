import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Story } from "@/components/Story";
import { requireUser } from "@/lib/supabase/server";
import { ladeSpielstand } from "@/lib/spielDaten";
import { gewinner } from "@/lib/duell";
import { rueckblickMontag, wochenRueckblick } from "@/lib/rueckblick";
import { sammelItem } from "@/lib/sammeln";
import { plusTage, tagKey } from "@/lib/zeit";

export const dynamic = "force-dynamic";

export default async function RueckblickSeite({ searchParams }: { searchParams: Promise<{ woche?: string }> }) {
  const { woche } = await searchParams;
  const { supabase, user } = await requireUser();
  if (!user) return null;
  const st = await ladeSpielstand(supabase, user.id);
  if (!st) return null;
  const montag = woche && /^\d{4}-\d{2}-\d{2}$/.test(woche) ? woche : rueckblickMontag(st.heute, st.montag, plusTage);
  const tage = Array.from({ length: 7 }, (_, i) => plusTage(montag, i));
  const vorTage = Array.from({ length: 7 }, (_, i) => plusTage(montag, i - 7));
  const ich = st.plaetze.find((p) => p.mitglied.id === user.id)!;
  const imZeitraum = (zeit: string) => tage.includes(tagKey(new Date(zeit)));
  const sek = new Map<string, number>();
  for (const z of st.zeiten.filter((x) => x.user_id === user.id)) sek.set(z.tag, (sek.get(z.tag) ?? 0) + z.sekunden);
  const duelle = st.duelle.filter((d) => d.status === "fertig" && [d.von, d.gegen].includes(user.id) && imZeitraum(d.fertig_at ?? d.created_at));
  const vonDuell = (id: string) => st.duellAntworten.filter((a) => a.duell_id === id);
  const combos = st.ereignisse.filter((e) => e.user_id === user.id && e.art === "combo" && tage.includes(e.schluessel.slice(6))).map((e) => Number(e.text) || 0);

  const { folien } = wochenRueckblick({
    name: ich.mitglied.name,
    montag,
    tage,
    antworten: st.tageFach.filter((t) => t.user_id === user.id).map((t) => ({ ...t, fach: st.kursName.get(t.course_id) ?? "Sonstiges" })),
    sekunden: sek,
    xpProTag: ich.xpProTag,
    xpVorwoche: vorTage.reduce((s, t) => s + (ich.xpProTag.get(t) ?? 0), 0),
    comboRekord: Math.max(0, ...combos),
    funde: st.funde.filter((f) => f.user_id === user.id && f.art === "sammel" && imZeitraum(f.created_at)).flatMap((f) => {
      const it = f.inhalt.id ? sammelItem(f.inhalt.id) : null;
      return it ? [{ emoji: it.emoji, name: it.name, seltenheit: it.seltenheit }] : [];
    }),
    duelle: { gespielt: duelle.length, gewonnen: duelle.filter((d) => gewinner(d, vonDuell(d.id)) === user.id).length },
    quizTage: st.quiz.filter((q) => q.user_id === user.id && q.fertig && tage.includes(q.tag)).length,
    andere: st.plaetze.filter((p) => p.mitglied.id !== user.id).map((p) => ({ name: p.mitglied.name, xp: tage.reduce((s, t) => s + (p.xpProTag.get(t) ?? 0), 0) })),
  });

  return (
    <>
      <Nav />
      <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-6 sm:px-6 lg:py-10">
        <div className="flex items-center justify-between text-sm">
          <Link href="/duell" className="font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">
            ← Duell & Rangliste
          </Link>
          <span className="flex gap-3">
            <Link href={`/duell/rueckblick?woche=${plusTage(montag, -7)}`} className="font-medium text-accent-600 dark:text-accent-400">
              ← Woche davor
            </Link>
            {montag < st.montag && (
              <Link href={`/duell/rueckblick?woche=${plusTage(montag, 7)}`} className="font-medium text-accent-600 dark:text-accent-400">
                Woche danach →
              </Link>
            )}
          </span>
        </div>
        <Story key={montag} folien={folien} zurueck="/duell" />
        <p className="text-center text-xs text-zinc-400">Antippen = weiter, links antippen = zurück, gedrückt halten = Pause.</p>
      </main>
    </>
  );
}
