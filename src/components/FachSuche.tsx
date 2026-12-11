import { ARTEN, type Treffer } from "@/lib/fachSuche";
import { textHtml } from "@/lib/markdown";

/** Suchfeld der Fach-Seite (GET, Ergebnis kommt vom Server) */
export function FachSuchfeld({ fachId, q }: { fachId: string; q: string }) {
  return (
    <form action={`/lernen/fach/${fachId}`} className="relative" role="search">
      <label className="relative block">
        <span className="sr-only">Im Fach suchen</span>
        <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden>
          <circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M13.5 13.5 17 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Im ganzen Fach suchen: Skript, Fragen, Altklausuren, Formeln, Begriffe, Karten, Dateien …"
          className="eingabe !pl-9"
          autoComplete="off"
          enterKeyHint="search"
        />
      </label>
    </form>
  );
}

const SICHTBAR = 8;

/** Treffer nach Art gruppiert; je Art die ersten 8, der Rest zum Aufklappen */
export function FachTreffer({ treffer, q, fachId }: { treffer: Treffer[]; q: string; fachId: string }) {
  const gruppen = ARTEN.map((a) => ({ ...a, liste: treffer.filter((t) => t.art === a.art) })).filter((g) => g.liste.length);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-zinc-500" aria-live="polite">
          {treffer.length ? `${treffer.length} Treffer für „${q}“` : `Nichts gefunden für „${q}“. Versuch es mit einem kürzeren Wort.`}
        </p>
        <a href={`/lernen/fach/${fachId}`} className="text-accent-600 hover:underline dark:text-accent-400">
          ✕ Suche beenden
        </a>
      </div>
      {gruppen.length > 1 && (
        <nav className="flex flex-wrap gap-1.5">
          {gruppen.map((g) => (
            <a key={g.art} href={`#treffer-${g.art}`} className="chip !px-3 !py-1 !text-xs">
              {g.titel} <span className="tabular-nums text-zinc-400">{g.liste.length}</span>
            </a>
          ))}
        </nav>
      )}
      {gruppen.map((g) => (
        <section key={g.art} id={`treffer-${g.art}`} className="flex scroll-mt-20 flex-col gap-2">
          <h2 className="abschnitt px-1">
            {g.titel} <span className="font-normal tabular-nums text-zinc-400">{g.liste.length}</span>
          </h2>
          <ul className="flex flex-col gap-2">
            {g.liste.slice(0, SICHTBAR).map((t, i) => (
              <TrefferKarte key={i} t={t} />
            ))}
          </ul>
          {g.liste.length > SICHTBAR && (
            <details className="flex flex-col gap-2">
              <summary className="cursor-pointer px-1 text-sm font-medium text-accent-600 dark:text-accent-400">Alle {g.liste.length} anzeigen</summary>
              <ul className="mt-2 flex flex-col gap-2">
                {g.liste.slice(SICHTBAR).map((t, i) => (
                  <TrefferKarte key={i} t={t} />
                ))}
              </ul>
            </details>
          )}
        </section>
      ))}
    </div>
  );
}

function TrefferKarte({ t }: { t: Treffer }) {
  const frage = t.art === "frage" || t.art === "altklausur" || t.art === "probeklausur" || t.art === "karte";
  return (
    <li className="karte flex flex-col gap-1.5 !p-4 [&_mark]:rounded [&_mark]:bg-amber-200/70 [&_mark]:px-0.5 [&_mark]:text-inherit dark:[&_mark]:bg-amber-400/30">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {!frage && <p className="font-semibold leading-snug">{t.titel}</p>}
          {t.quelle && <p className="text-xs text-zinc-500">{t.quelle}</p>}
        </div>
        <a href={t.href} className="shrink-0 text-xs font-medium text-accent-600 hover:underline dark:text-accent-400">
          {t.art === "zusammenfassung" ? "Im Skript öffnen" : t.art === "datei" ? "Zur Datei" : t.art === "formel" ? "In der Formelsammlung" : t.art === "begriff" ? "Zum Begriff" : "Üben"} →
        </a>
      </div>
      {t.ausschnitt && <p className={`text-sm leading-relaxed ${frage ? "" : "text-zinc-600 dark:text-zinc-400"}`} dangerouslySetInnerHTML={{ __html: t.ausschnitt }} />}
      {t.anzahl !== undefined && t.anzahl > 1 && <p className="text-xs text-zinc-400">{t.anzahl} Fundstellen</p>}
      {t.antwort && (
        <details className="rounded-xl bg-zinc-50 text-sm dark:bg-zinc-800/60">
          <summary className="cursor-pointer px-3 py-2 font-medium">{t.art === "formel" ? "Formel" : t.art === "karte" ? "Rückseite" : "Lösung"}</summary>
          <div className="prosa px-3 pb-3 text-sm" dangerouslySetInnerHTML={{ __html: textHtml(t.antwort) }} />
        </details>
      )}
    </li>
  );
}
