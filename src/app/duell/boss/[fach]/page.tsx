import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Abfrage, type Karte } from "@/components/Abfrage";
import { requireUser } from "@/lib/supabase/server";
import { ladeLetzte } from "@/lib/gruppeDaten";
import { zufallsAuswahl } from "@/lib/duell";
import { anzeigeName, kurzTitel, type KatalogFrage } from "@/lib/lernen";
import { kurz } from "@/lib/farben";
import { kartenHtml } from "@/lib/karten";
import { bossFuer } from "@/lib/spiel";

export const dynamic = "force-dynamic";

/** Boss angreifen: bis zu 40 Fragen des Fachs, die bei mir noch nicht sitzen (nie gesehen und nicht gewusst zuerst) */
export default async function BossAngriff({ params }: { params: Promise<{ fach: string }> }) {
  const { fach } = await params;
  const { supabase, user } = await requireUser();
  if (!user) return null;
  const { data: kurse } = await supabase.from("courses").select("id, name");
  const name = (n: string) => kurz(anzeigeName(n));
  const gewaehlt = (kurse ?? []).find((k) => k.id === fach);
  const ids = (kurse ?? []).filter((k) => gewaehlt && name(k.name) === name(gewaehlt.name)).map((k) => k.id);
  const { data: th } = ids.length ? await supabase.from("lernthemen").select("id, titel, course_id, katalog").eq("status", "fertig").in("course_id", ids) : { data: [] };
  const themen = (th ?? []) as { id: string; titel: string; course_id: string; katalog: KatalogFrage[] | null }[];
  const letzte = (await ladeLetzte(supabase, themen.map((t) => t.id))).filter((l) => l.user_id === user.id && l.art === "katalog");
  const stand = new Map(letzte.map((l) => [`${l.thema_id}|${l.nr}`, l.bewertung]));
  const offen = themen.flatMap((t) => (t.katalog ?? []).flatMap((k, nr) => (k?.frage && stand.get(`${t.id}|${nr}`) !== "richtig" ? [{ t, k, nr, b: stand.get(`${t.id}|${nr}`) }] : [])));
  // zuerst, was schon mal danebenging, dann Neues, dann teilweise
  const rang = (b?: string) => (b === "falsch" ? 0 : b === undefined ? 1 : 2);
  const gemischt = zufallsAuswahl(offen, offen.length).sort((a, b) => rang(a.b) - rang(b.b)).slice(0, 40);
  const karten: Karte[] = kartenHtml(zufallsAuswahl(gemischt, gemischt.length).map(({ t, k, nr }) => ({ ...k, themaId: t.id, nr, thema: kurzTitel(t.titel), kursId: t.course_id, stelleThemaId: k.stelle_thema })));
  const fachName = gewaehlt ? name(gewaehlt.name) : "Fach";
  const boss = bossFuer(fachName);
  return (
    <>
      <Nav />
      <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6 sm:px-6 lg:py-10">
        <Link href="/duell" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Duell & Rangliste</Link>
        <h1 className="seitentitel">
          {boss.emoji} Angriff auf {boss.name}
        </h1>
        <p className="text-sm text-zinc-500">
          {fachName}: {offen.length} Fragen sitzen bei dir noch nicht. Jede, die du jetzt weißt, ist ein Treffer. Zuerst kommen die, die schon mal danebengingen.
        </p>
        {karten.length ? <Abfrage karten={karten} filter={false} /> : <p className="karte text-sm text-zinc-500">Bei dir sitzt in {fachName} schon alles. 🎉</p>}
      </main>
    </>
  );
}
