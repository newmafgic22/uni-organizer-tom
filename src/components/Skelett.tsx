import { Nav } from "@/components/Nav";

const balken = "rounded-md bg-zinc-200 dark:bg-zinc-800";

/** Platzhalter, während eine Seite lädt: angedeutete Karten statt leerem Bildschirm */
export function Skelett({ art }: { art: "liste" | "thema" | "abfrage" }) {
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5 animate-pulse" aria-busy="true" aria-label="Lädt">
        <div className={`h-4 w-24 ${balken}`} />
        <div className={`h-8 w-64 ${balken} rounded-lg`} />
        {art === "liste" &&
          [0, 1, 2, 3].map((i) => (
            <div key={i} className="karte flex items-center gap-3">
              <div className="h-11 w-11 shrink-0 rounded-full bg-zinc-200 dark:bg-zinc-800" />
              <div className="flex flex-1 flex-col gap-2">
                <div className={`h-4 w-40 ${balken}`} />
                <div className={`h-3 w-28 ${balken}`} />
              </div>
            </div>
          ))}
        {art === "thema" && (
          <>
            <div className="h-11 rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
            <div className="karte flex flex-col gap-3">
              {[90, 100, 80, 95, 60, 100, 85].map((w, i) => (
                <div key={i} className={`h-3.5 ${balken}`} style={{ width: `${w}%` }} />
              ))}
            </div>
          </>
        )}
        {art === "abfrage" && (
          <>
            <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800" />
            <div className="karte flex flex-col gap-4 !p-7">
              <div className={`h-3 w-20 ${balken}`} />
              <div className={`h-6 w-11/12 ${balken}`} />
              <div className={`h-6 w-2/3 ${balken}`} />
              <div className="mt-2 h-10 w-40 rounded-xl bg-zinc-200 dark:bg-zinc-800" />
            </div>
          </>
        )}
      </main>
    </>
  );
}
