import { Chips } from "@/components/Auswahl";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { fachVon, ladeFaecher } from "@/lib/gliederung";
import { kurz, kursFarbe } from "@/lib/farben";
import { fachKnoten } from "@/lib/mindmap";
import { Mindmap } from "@/components/Mindmap";

export const dynamic = "force-dynamic";

/** Mindmap pro Fach aus Kapiteln, Themen und Überschriften der Zusammenfassungen */
export default async function MindmapSeite({ searchParams }: { searchParams: Promise<{ kurs?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const faecher = await ladeFaecher(supabase, { mitText: true }).catch(() => []);
  const fach = (sp.kurs ? fachVon(faecher, sp.kurs) : undefined) ?? faecher[0];
  const wurzel = fach ? fachKnoten({ ...fach, name: kurz(fach.name) }) : null;

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <h1 className="seitentitel">Mindmap{fach ? ` ${kurz(fach.name)}` : ""}</h1>
        {faecher.length > 1 && (
          <div className="">
            <Chips
              name="Fach"
              gewaehlt={[fach?.id ?? ""]}
              optionen={faecher.map((f) => ({
                wert: f.id,
                text: (
                  <>
                    <span className="h-2 w-2 rounded-full" style={{ background: kursFarbe(f.name) }} aria-hidden />
                    {kurz(f.name)}
                  </>
                ),
                href: `/lernen/mindmap?kurs=${f.id}`,
              }))}
            />
          </div>
        )}
        {wurzel ? <Mindmap key={wurzel.id} wurzel={wurzel} /> : <p className="karte text-sm text-zinc-500">Noch keine fertigen Zusammenfassungen.</p>}
      </main>
    </>
  );
}
