import Link from "next/link";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { KlausurAuswerten } from "@/components/KlausurAuswerten";
import { KLAUSUR_2026_ID, KLAUSUR_2026_TITEL, eintragSaeubern } from "@/lib/gvwlKlausur2026";
import { kursFarbe } from "@/lib/farben";

export const dynamic = "force-dynamic";

/** Meine Klausur auswerten: eigene Antworten aus der echten GVWL-Klausur eintragen und Punkte ausrechnen (pro Person) */
export default async function KlausurAuswertenSeite() {
  const { supabase, user } = await requireUser();
  const [{ data: einst }, { data: kurse }] = await Promise.all([
    supabase.from("user_settings").select("notenrechner").eq("user_id", user?.id ?? "").maybeSingle(),
    supabase.from("courses").select("id, name"),
  ]);
  const roh = ((einst?.notenrechner ?? {}) as Record<string, unknown>)[`_klausur:${KLAUSUR_2026_ID}`];
  const kurs = ((kurse ?? []) as { id: string; name: string }[]).find((k) => /volkswirtschaft/i.test(k.name));
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-zinc-500">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: kursFarbe("Grundlagen der Volkswirtschaftslehre") }} aria-hidden />
            GVWL · {KLAUSUR_2026_TITEL}
          </p>
          <h1 className="seitentitel">Meine Klausur auswerten</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Trag ein, was du in der Klausur angekreuzt oder ausgerechnet hast. Die Fragen stehen hier in fester Reihenfolge, deine Version kann eine andere
            Reihenfolge haben. Such die Frage deshalb über ein Stichwort und tipp auf den Text deiner Antwort. Die Lösungen siehst du erst nach „Auswerten“.
            Alles wird nur für dich gespeichert und lässt sich später ändern.
          </p>
        </div>
        <KlausurAuswerten start={eintragSaeubern(roh)} kursId={kurs?.id ?? null} />
      </main>
    </>
  );
}
