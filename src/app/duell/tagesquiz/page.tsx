import Link from "next/link";
import { Nav } from "@/components/Nav";
import { PERSONEN_FARBEN } from "@/components/Avatar";
import { TagesQuiz } from "@/components/TagesQuiz";
import { requireUser } from "@/lib/supabase/server";
import { ladeMitglieder } from "@/lib/gruppeDaten";
import { tagesquizFragen, type QuizZeile } from "@/lib/spielDaten";
import { kurzTitel, type KatalogFrage } from "@/lib/lernen";
import { kartenHtml } from "@/lib/karten";
import type { Karte } from "@/components/Abfrage";
import { fmtTag, tagKey } from "@/lib/zeit";
import { quizSerie, type Profil } from "@/lib/spiel";

export const dynamic = "force-dynamic";

export default async function TagesQuizSeite() {
  const { supabase, user } = await requireUser();
  if (!user) return null;
  const heute = tagKey(new Date());
  const besitzer = (user.app_metadata?.besitzer as string | undefined) || user.id;
  const [fragen, mitglieder, { data: qz }, profilRpc] = await Promise.all([
    tagesquizFragen(supabase, besitzer, heute),
    ladeMitglieder(supabase, user.id),
    supabase.from("tagesquiz").select("*").gte("tag", "2026-11-01").order("tag", { ascending: false }).limit(200),
    supabase.rpc("gruppe_profile"),
  ]);
  const profile = new Map(((profilRpc.data ?? []) as { id: string; profil: Profil }[]).map((p) => [p.id, p.profil]));
  const ids = [...new Set(fragen.map((f) => f.t))];
  const { data: th } = ids.length ? await supabase.from("lernthemen").select("id, titel, course_id, katalog").in("id", ids) : { data: [] };
  const nachId = new Map((th ?? []).map((t) => [t.id as string, t as { id: string; titel: string; course_id: string; katalog: KatalogFrage[] | null }]));
  const karten: Karte[] = kartenHtml(
    fragen.flatMap((f) => {
      const t = nachId.get(f.t);
      const k = t?.katalog?.[f.n];
      return k ? [{ ...k, themaId: f.t, nr: f.n, thema: kurzTitel(t!.titel), kursId: t!.course_id, art: "katalog" as const }] : [];
    }),
  );
  const zeilen = (qz ?? []) as QuizZeile[];
  const meine = zeilen.find((z) => z.user_id === user.id && z.tag === heute) ?? null;
  const andere = mitglieder
    .filter((m) => !m.ich)
    .map((m, i) => ({
      id: m.id,
      name: m.name,
      farbe: PERSONEN_FARBEN[(i + 1) % PERSONEN_FARBEN.length],
      profil: profile.get(m.id) ?? null,
      zeile: zeilen.find((z) => z.user_id === m.id && z.tag === heute && z.fertig) ?? null,
    }));
  const serie = quizSerie(new Set(zeilen.filter((z) => z.user_id === user.id && z.fertig).map((z) => z.tag)), heute);
  const ich = mitglieder.find((m) => m.ich);
  return (
    <>
      <Nav />
      <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6 sm:px-6 lg:py-10">
        <Link href="/duell" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Duell & Rangliste</Link>
        <header>
          <h1 className="seitentitel">🧩 Tages-Quiz</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {fmtTag(heute)} · 3 Fragen, für alle gleich, ein Versuch. Morgen gibt es neue.
          </p>
        </header>
        {karten.length < 3 ? (
          <p className="karte text-sm text-zinc-500">Heute gibt es noch keine Multiple-Choice-Fragen. Schau später nochmal vorbei.</p>
        ) : (
          <TagesQuiz
            karten={karten}
            start={meine ? { antworten: meine.antworten, fertig: meine.fertig } : { antworten: [], fertig: false }}
            ich={{ id: user.id, name: ich?.name ?? "Du", farbe: PERSONEN_FARBEN[0], profil: profile.get(user.id) ?? null }}
            andere={andere}
            serie={serie}
            tag={heute}
          />
        )}
      </main>
    </>
  );
}
