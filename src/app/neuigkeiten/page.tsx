import Link from "next/link";
import { Nav } from "@/components/Nav";
import { NeuigkeitInhalt } from "@/components/NeuigkeitInhalt";
import { NEUIGKEITEN } from "@/lib/neuigkeiten";

export default function Neuigkeiten() {
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="seitentitel">Was ist neu</h1>
          <Link href="/hilfe" className="knopf-2">Zur Hilfe</Link>
        </div>
        <p className="text-sm text-zinc-500">Alle Updates der App, das neueste oben.</p>
        {NEUIGKEITEN.map((n) => (
          <section key={n.id} className="karte">
            <NeuigkeitInhalt n={n} />
          </section>
        ))}
      </main>
    </>
  );
}
