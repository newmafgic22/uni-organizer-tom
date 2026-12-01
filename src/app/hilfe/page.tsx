import Link from "next/link";
import { Nav } from "@/components/Nav";
import { FAQ, TOUR } from "@/lib/hilfe";
import { WillkommenOeffnen } from "@/components/Willkommen";

export default async function Hilfe({ searchParams }: { searchParams: Promise<{ tour?: string }> }) {
  const { tour } = await searchParams;
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="seitentitel">Hilfe</h1>
          <div className="flex flex-wrap gap-2">
            <Link href="/neuigkeiten" className="knopf-2">✨ Was ist neu</Link>
            <WillkommenOeffnen sofort={tour === "1"} />
          </div>
        </div>

        <section className="flex flex-col gap-3">
          <h2 className="abschnitt">Was kann die App?</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {TOUR.slice(1).map((s) => (
              <li key={s.titel} className="karte flex flex-col gap-2">
                <h3 className="font-semibold">
                  <span aria-hidden className="mr-2">{s.emoji}</span>
                  {s.titel}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-300">{s.text}</p>
                {s.link && (
                  <Link href={s.link.href} className="mt-auto self-start text-sm font-medium text-accent-600 hover:underline dark:text-accent-400">
                    {s.link.label} →
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="karte flex flex-col gap-1">
          <h2 className="abschnitt mb-1">Häufige Fragen</h2>
          {FAQ.map((f) => (
            <details key={f.frage} className="border-t border-zinc-200 py-2 first-of-type:border-t-0 dark:border-zinc-800">
              <summary className="cursor-pointer text-sm font-medium">{f.frage}</summary>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{f.antwort}</p>
            </details>
          ))}
        </section>
      </main>
    </>
  );
}
