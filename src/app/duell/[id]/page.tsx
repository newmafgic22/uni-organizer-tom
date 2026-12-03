import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { DuellSpiel } from "@/components/DuellSpiel";
import { PERSONEN_FARBEN } from "@/components/Avatar";
import { requireUser } from "@/lib/supabase/server";
import { ladeMitglieder } from "@/lib/gruppeDaten";
import { kurzTitel, type KatalogFrage } from "@/lib/lernen";
import { kartenHtml } from "@/lib/karten";
import type { Karte } from "@/components/Abfrage";
import type { Duell, DuellAntwort } from "@/lib/duell";
import { stickerVon, vorrat, type Kauf } from "@/lib/shop";

export const dynamic = "force-dynamic";

export default async function DuellSeite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await requireUser();
  if (!user) notFound();
  const [{ data: d }, { data: a }, mitglieder, { data: kz }] = await Promise.all([
    supabase.from("duelle").select("*").eq("id", id).maybeSingle(),
    supabase.from("duell_antworten").select("*").eq("duell_id", id),
    ladeMitglieder(supabase, user.id),
    supabase.from("shop_kaeufe").select("*").eq("user_id", user.id),
  ]);
  const kaeufe = (kz ?? []) as Kauf[];
  const joker = Object.fromEntries(["joker-5050", "joker-zeit", "joker-doppelt"].map((j) => [j, vorrat(kaeufe, user.id, j)]));
  const benutzt = kaeufe.filter((k) => k.artikel.startsWith("joker-") && k.ziel?.startsWith(`${id}:`)).map((k) => `${k.artikel}:${k.ziel!.split(":")[1]}`);
  if (!d) notFound();
  const duell = d as Duell;
  const themenIds = [...new Set(duell.fragen.map((f) => f.t))];
  const { data: th } = await supabase.from("lernthemen").select("id, titel, course_id, katalog").in("id", themenIds);
  const nachId = new Map((th ?? []).map((t) => [t.id as string, t as { id: string; titel: string; course_id: string; katalog: KatalogFrage[] | null }]));
  const karten: Karte[] = kartenHtml(
    duell.fragen.map((f) => {
      const t = nachId.get(f.t);
      const k = (t?.katalog ?? [])[f.n];
      return k
        ? { ...k, themaId: f.t, nr: f.n, thema: kurzTitel(t!.titel), kursId: t!.course_id, art: "katalog" as const }
        : { frage: "Diese Frage gibt es nicht mehr.", antwort: "", afb: 1, themaId: f.t, nr: f.n };
    }),
  );
  const ich = user.id;
  const gegnerId = duell.von === ich ? duell.gegen : duell.von;
  const name = (uid: string) => mitglieder.find((m) => m.id === uid)?.name ?? "Gegner";
  return (
    <>
      <Nav />
      <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6 sm:px-6 lg:py-10">
        <Link href="/duell" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Duell & Rangliste</Link>
        <DuellSpiel
          start={{ duell, antworten: (a ?? []) as DuellAntwort[], jetzt: Date.now() }}
          karten={karten}
          ich={{ id: ich, name: name(ich), farbe: PERSONEN_FARBEN[0] }}
          gegner={{ id: gegnerId, name: name(gegnerId), farbe: PERSONEN_FARBEN[1] }}
          joker={joker}
          benutzt={benutzt}
          sticker={stickerVon(kaeufe, ich)}
        />
      </main>
    </>
  );
}
