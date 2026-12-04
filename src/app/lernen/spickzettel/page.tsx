import Link from "next/link";
import { Nav } from "@/components/Nav";
import { SpickzettelBlatt } from "@/components/SpickzettelBlatt";
import { requireUser } from "@/lib/supabase/server";
import { fachVon, ladeFaecher } from "@/lib/gliederung";
import { kurz, kursFarbe } from "@/lib/farben";
import { hatSpickzettel, pruefeSpickzettel, spickRegel, type Spickzettel } from "@/lib/spickzettel";
import { markdown } from "@/lib/markdown";

export const dynamic = "force-dynamic";

/** Spickzettel-Vorschlag zum Ausdrucken für Fächer, in denen einer in der Klausur erlaubt ist */
export default async function SpickzettelSeite({ searchParams }: { searchParams: Promise<{ kurs?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const faecher = (await ladeFaecher(supabase).catch(() => [])).filter((f) => hatSpickzettel(f.name));
  const fach = (sp.kurs ? fachVon(faecher, sp.kurs) : undefined) ?? faecher[0];
  let zettel: Spickzettel | null = null;
  if (fach) {
    const { data } = await supabase.from("courses").select("spickzettel").in("id", fach.kursIds);
    zettel = (data ?? []).map((k) => pruefeSpickzettel(k.spickzettel)).find(Boolean) ?? null;
  }
  const regel = fach ? spickRegel(fach.name) : null;

  return (
    <>
      {/* nur auf dieser Seite: randlos auf A4 drucken */}
      <style>{"@page { size: A4 portrait; margin: 0; }"}</style>
      <Nav />
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5 print:!m-0 print:!max-w-none print:!p-0 print:!gap-0">
        <Link href={fach ? `/lernen/fach/${fach.id}` : "/lernen"} className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 print:hidden">
          ← {fach ? kurz(fach.name) : "Lernen"}
        </Link>
        <div className="print:hidden">
          <h1 className="seitentitel">Spickzettel{fach ? ` ${kurz(fach.name)}` : ""}</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Ein fertiger Vorschlag für deinen Spickzettel, aus den Zusammenfassungen, der Formelsammlung und den Übungsaufgaben. {regel?.regel}
          </p>
        </div>

        {faecher.length > 1 && (
          <div className="flex flex-wrap gap-2 print:hidden">
            {faecher.map((f) => (
              <Link key={f.id} href={`/lernen/spickzettel?kurs=${f.id}`} className={`chip !px-3 !py-1.5 !text-sm ${f.id === fach?.id ? "!bg-accent-600 !text-white" : ""}`}>
                <span className="h-2 w-2 rounded-full" style={{ background: kursFarbe(f.name) }} aria-hidden />
                {kurz(f.name)}
              </Link>
            ))}
          </div>
        )}

        {!fach ? (
          <p className="karte text-sm text-zinc-500">In keinem deiner Fächer ist bisher ein Spickzettel erlaubt.</p>
        ) : !zettel ? (
          <p className="karte text-sm text-zinc-500">
            Der Spickzettel für {kurz(fach.name)} wird gerade erstellt. Das passiert automatisch, sobald alle Vorlesungen des Fachs zusammengefasst sind. Schau in einer Weile nochmal rein.
          </p>
        ) : (
          <>
            <p className="kasten kasten-warnung !m-0 text-sm print:hidden">
              Prüfe vor der Klausur in den Folien oder im Forum, ob der Spickzettel gedruckt sein darf oder von Hand geschrieben sein muss. Wenn er handschriftlich sein muss, nimm diesen Vorschlag als Vorlage zum Abschreiben.
            </p>
            <SpickzettelBlatt
              bloecke={zettel.bloecke.map((b) => ({ titel: b.titel, html: markdown(b.inhalt) }))}
              seiten={regel?.seiten ?? 2}
              kursId={fach.id}
              fach={`Spickzettel ${kurz(fach.name)}`}
            />
          </>
        )}
      </main>
    </>
  );
}
