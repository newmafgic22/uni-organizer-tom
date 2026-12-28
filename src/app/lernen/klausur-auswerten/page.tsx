import Link from "next/link";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { KlausurAuswerten, type AufgabenHtml } from "@/components/KlausurAuswerten";
import { auswertKlausur, leseEintrag } from "@/lib/klausurAuswertung";
import { ladeMitglieder } from "@/lib/gruppeDaten";
import { textHtml } from "@/lib/markdown";
import { kursFarbe } from "@/lib/farben";

export const dynamic = "force-dynamic";

/** Meine Klausur auswerten: eigene Antworten aus einer echten Klausur eintragen (?klausur=) und Punkte ausrechnen (pro Person) */
export default async function KlausurAuswertenSeite({ searchParams }: { searchParams: Promise<{ klausur?: string }> }) {
  const klausur = auswertKlausur((await searchParams).klausur);
  const { supabase, user } = await requireUser();
  const [{ data: einst }, { data: kurse }, mitglieder] = await Promise.all([
    supabase.from("user_settings").select("notenrechner").eq("user_id", user?.id ?? "").maybeSingle(),
    supabase.from("courses").select("id, name"),
    ladeMitglieder(supabase, user?.id ?? ""),
  ]);
  const kurs = ((kurse ?? []) as { id: string; name: string }[]).find((k) => klausur.kursPasst.test(k.name));
  const uebenHref = !kurs ? null : klausur.fach === "GVWL" ? `/lernen/altklausuren?kurs=${kurs.id}&termin=echt-2026` : `/lernen/probeklausur?kurs=${kurs.id}&nr=${klausur.festNr}`;
  const andere = mitglieder.filter((m) => !m.ich);
  // Formeln schon hier setzen, der Browser bekommt fertiges HTML
  const html: AufgabenHtml | undefined = klausur.aufgaben.some((a) => a.f.includes("$"))
    ? Object.fromEntries(klausur.aufgaben.map((a) => [a.id, { f: textHtml(a.f), o: (a.o ?? []).map((o) => textHtml(o)), e: textHtml(a.e) }]))
    : undefined;
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-zinc-500">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: kursFarbe(klausur.fachName) }} aria-hidden />
            {klausur.titel}
          </p>
          <h1 className="seitentitel">Meine Klausur auswerten</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Trag ein, was du in der Klausur angekreuzt oder ausgerechnet hast.{" "}
            {klausur.original
              ? `Die Aufgaben stehen hier wie in ${klausur.original}, mit denselben Nummern und Buchstaben. Hattest du die andere Version, such die Frage über ein Stichwort.`
              : "Die Fragen stehen hier in fester Reihenfolge, deine Version kann eine andere Reihenfolge haben. Such die Frage deshalb über ein Stichwort und tipp auf den Text deiner Antwort."}{" "}
            Die Lösungen siehst du erst nach „Auswerten“. Alles wird nur für dich gespeichert, außer du gibst dein Ergebnis für den Vergleich frei.
          </p>
        </div>
        <KlausurAuswerten key={klausur.id} klausurId={klausur.id} start={leseEintrag(klausur, einst?.notenrechner)} html={html} uebenHref={uebenHref} partner={andere.length ? andere.map((m) => m.name).join(" und ") : null} />
      </main>
    </>
  );
}
