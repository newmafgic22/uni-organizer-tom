"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DuellEinladung, useOffeneDuelle } from "@/components/DuellHinweis";
import { ErfolgHinweise, useSpielHinweise } from "@/components/ErfolgHinweise";
import { ComboHinweis } from "@/components/ComboHinweis";
import { LernTimer, SimEinladung } from "@/components/LernHinweise";

// Einfache Strich-Icons (24×24)
const ICON: Record<string, string> = {
  "/": "M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5",
  "/kalender": "M4 6.5h16V20H4zM4 10.5h16M8.5 3.5v5M15.5 3.5v5",
  "/material": "M3.5 6.5h6l2 2h9V19h-17z",
  "/lernen": "M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13",
  "/einstellungen": "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-1.7-1L15 3.5h-4l-.3 2.5a7.6 7.6 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 1.7 1l.3 2.5h4l.3-2.5a7.6 7.6 0 0 0 1.7-1l2.4 1 2-3.4z",
  "/hilfe": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01",
  "/duell": "M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v3M8.5 20h7M10 17h4",
  "/profil": "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c1.2-3.6 4.1-5.5 7.5-5.5s6.3 1.9 7.5 5.5",
  "/lernen/wiederholen": "M4 12a8 8 0 0 1 14-5.3M20 4v4h-4M20 12a8 8 0 0 1-14 5.3M4 20v-4h4",
};

const LINKS = [
  ["/", "Start"],
  ["/kalender", "Kalender"],
  ["/lernen", "Lernen"],
  ["/material", "Material"],
  ["/duell", "Duell"],
  ["/einstellungen", "Einstellungen"],
] as const;

export function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={ICON[name]} />
    </svg>
  );
}

function Logo() {
  return (
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent-500 to-violet-500 text-sm font-bold text-white shadow-sm">
      U
    </span>
  );
}

export function Nav() {
  const pfad = usePathname() ?? "/";
  const offen = useOffeneDuelle();
  const spiel = useSpielHinweise();
  const zahl = (href: string) =>
    href === "/duell" && offen.length > 0 ? (
      <span className="absolute -top-1 -right-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white">{offen.length}</span>
    ) : null;
  const aktiv = (href: string) => (href === "/" ? pfad === "/" : pfad === href || pfad.startsWith(`${href}/`));
  return (
    <>
      {/* PC / iPad quer: Seitenleiste links */}
      <aside className="seitenleiste fixed inset-y-0 left-0 z-20 hidden w-60 flex-col gap-1 border-r border-zinc-200/80 bg-white/70 px-3 py-5 backdrop-blur-xl lg:flex dark:border-zinc-800 dark:bg-zinc-900/60 print:hidden">
        <Link href="/" className="mb-6 flex items-center gap-2.5 px-2 font-semibold tracking-tight">
          <Logo />
          <span>Uni-Organizer</span>
        </Link>
        {LINKS.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={aktiv(href) ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
              aktiv(href)
                ? "bg-accent-50 font-semibold text-accent-700 dark:bg-accent-500/15 dark:text-accent-300"
                : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            }`}
          >
            <span className="relative">
              <Icon name={href} className="h-5 w-5" />
              {zahl(href)}
            </span>
            {label}
          </Link>
        ))}
        <Link
          href="/shop"
          aria-current={aktiv("/shop") ? "page" : undefined}
          className={`mt-auto flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
            aktiv("/shop")
              ? "bg-accent-50 font-semibold text-accent-700 dark:bg-accent-500/15 dark:text-accent-300"
              : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          }`}
        >
          <span className="grid h-5 w-5 place-items-center text-base">🪙</span>
          <span className="flex-1">Shop</span>
          {spiel.level?.muenzen !== undefined && <span className="text-xs font-semibold tabular-nums text-amber-600 dark:text-amber-400">{spiel.level.muenzen}</span>}
        </Link>
        <Link
          href="/profil"
          aria-current={aktiv("/profil") ? "page" : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
            aktiv("/profil")
              ? "bg-accent-50 font-semibold text-accent-700 dark:bg-accent-500/15 dark:text-accent-300"
              : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          }`}
        >
          <Icon name="/profil" className="h-5 w-5" />
          <span className="min-w-0 flex-1">
            Profil
            {spiel.level && (
              <span className="mt-1 block">
                <span className="flex items-center justify-between text-[11px] font-normal text-zinc-500">
                  <span className="truncate">
                    Lvl {spiel.level.level} · {spiel.level.emoji} {spiel.level.titel}
                  </span>
                </span>
                <span className="balken mt-0.5 block h-1">
                  <span className="absolute inset-y-0 left-0 rounded-full bg-accent-500" style={{ width: `${spiel.level.prozent}%` }} />
                </span>
              </span>
            )}
          </span>
        </Link>
        <Link
          href="/hilfe"
          aria-current={aktiv("/hilfe") ? "page" : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
            aktiv("/hilfe")
              ? "bg-accent-50 font-semibold text-accent-700 dark:bg-accent-500/15 dark:text-accent-300"
              : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          }`}
        >
          <Icon name="/hilfe" className="h-5 w-5" />
          Hilfe
        </Link>
        <Link href="/lernen/wiederholen" className="knopf mt-2">
          <Icon name="/lernen/wiederholen" className="h-4 w-4" />
          Heute wiederholen
        </Link>
      </aside>

      {/* iPad hoch / kleines Fenster: Leiste oben */}
      <header data-nav className="sticky top-0 z-20 hidden border-b border-zinc-200/80 bg-white/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl sm:block lg:hidden dark:border-zinc-800 dark:bg-zinc-950/80 print:hidden">
        <nav className="mx-auto flex h-14 max-w-5xl items-center gap-1 px-4">
          <Link href="/" className="mr-3 flex items-center gap-2 font-semibold tracking-tight">
            <Logo />
            <span className="hidden md:inline">Uni-Organizer</span>
          </Link>
          {LINKS.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={aktiv(href) ? "page" : undefined}
              className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm whitespace-nowrap transition-colors ${
                aktiv(href)
                  ? "bg-accent-50 font-semibold text-accent-700 dark:bg-accent-500/15 dark:text-accent-300"
                  : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
              }`}
            >
              <span className="relative">
                <Icon name={href} className="h-4 w-4" />
                {zahl(href)}
              </span>
              {label}
            </Link>
          ))}
          <Link href="/shop" className="ml-auto flex h-8 items-center gap-1 rounded-xl px-2 text-xs font-semibold text-amber-600 hover:bg-zinc-100 dark:text-amber-400 dark:hover:bg-zinc-800" aria-label="Shop" title="Münzen-Shop">
            🪙{spiel.level?.muenzen !== undefined && <span className="tabular-nums">{spiel.level.muenzen}</span>}
          </Link>
          <Link href="/profil" className="flex h-8 items-center gap-1 rounded-xl px-2 text-xs font-semibold text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Profil" title="Profil">
            <Icon name="/profil" className="h-5 w-5" />
            {spiel.level && <span>Lvl {spiel.level.level}</span>}
          </Link>
          <Link href="/hilfe" className="grid h-8 w-8 place-items-center rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Hilfe" title="Hilfe">
            <Icon name="/hilfe" className="h-5 w-5" />
          </Link>
        </nav>
      </header>

      {/* Handy: Leiste unten, gut mit dem Daumen erreichbar */}
      <nav className="seitenleiste fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-zinc-200/80 bg-white/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl sm:hidden dark:border-zinc-800 dark:bg-zinc-950/85 print:hidden" style={{ gridTemplateColumns: `repeat(${LINKS.length}, minmax(0, 1fr))` }}>
        {LINKS.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={aktiv(href) ? "page" : undefined}
            className={`flex min-w-0 flex-col items-center gap-1 pt-2 pb-1.5 text-[10px] font-medium tracking-tight ${
              aktiv(href) ? "text-accent-600 dark:text-accent-400" : "text-zinc-500"
            }`}
          >
            <span className={`relative grid h-7 w-12 place-items-center rounded-full transition-colors ${aktiv(href) ? "bg-accent-100 dark:bg-accent-500/20" : ""}`}>
              <Icon name={href} className="h-5 w-5" />
              {zahl(href)}
            </span>
            {label}
          </Link>
        ))}
      </nav>
      {/* Handy: Abstand oben für die Statusleiste (Home-Bildschirm-App) */}
      <div className="h-[env(safe-area-inset-top)] sm:hidden print:hidden" />
      <DuellEinladung liste={offen} />
      <SimEinladung />
      <LernTimer />
      <ErfolgHinweise hinweise={spiel.hinweise} weg={spiel.weg} />
      <ComboHinweis />
    </>
  );
}
