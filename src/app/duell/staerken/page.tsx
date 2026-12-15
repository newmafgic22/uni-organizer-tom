import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Abfrage, type Karte } from "@/components/Abfrage";
import { requireUser } from "@/lib/supabase/server";
import { ladeLetzte, ladeMitglieder } from "@/lib/gruppeDaten";
import { staerkenVon } from "@/lib/gruppe";
import { zufallsAuswahl } from "@/lib/duell";
import { kurzTitel, type KatalogFrage } from "@/lib/lernen";
import { kartenHtml } from "@/lib/karten";

export const dynamic = "force-dynamic";

/** Von den Stärken des anderen lernen: Fragen, die er zuletzt gewusst hat und ich (noch) nicht */
export default async function Staerken({ searchParams }: { searchParams: Promise<{ von?: string }> }) {
  const { von } = await searchParams;
  const { supabase, user } = await requireUser();
  if (!user) return null;
  const mitglieder = await ladeMitglieder(supabase, user.id);
  const m = mitglieder.find((x) => x.id === von && !x.ich);
  const auswahl = m ? zufallsAuswahl(staerkenVon(await ladeLetzte(supabase), m.id, user.id), 40) : [];
  const ids = [...new Set(auswahl.map((f) => f.thema_id))];
  const { data } = ids.length ? await supabase.from("lernthemen").select("id, titel, course_id, katalog").in("id", ids) : { data: [] };
  const nachId = new Map((data ?? []).map((t) => [t.id as string, t as { id: string; titel: string; course_id: string; katalog: KatalogFrage[] | null }]));
  const karten: Karte[] = auswahl.flatMap((f) => {
    const t = nachId.get(f.thema_id);
    const k = t?.katalog?.[f.nr];
    return k ? [{ ...k, themaId: t!.id, nr: f.nr, thema: kurzTitel(t!.titel), kursId: t!.course_id, stelleThemaId: k.stelle_thema }] : [];
  });
  return (
    <>
      <Nav />
      <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6 sm:px-6 lg:py-10">
        <Link href="/duell" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Duell & Rangliste</Link>
        <h1 className="seitentitel">🧠 {m ? `${m.name}s Stärken` : "Stärken üben"}</h1>
        <p className="text-sm text-zinc-500">{m ? `Fragen, die ${m.name} zuletzt gewusst hat und die bei dir noch nicht sitzen. Danach seid ihr gleichauf.` : "Person nicht gefunden."}</p>
        {karten.length ? <Abfrage karten={kartenHtml(karten)} filter={false} /> : <p className="karte text-sm text-zinc-500">Gerade nichts aufzuholen. 🎉</p>}
      </main>
    </>
  );
}
