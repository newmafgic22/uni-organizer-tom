import Link from "next/link";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { ladeFaecher } from "@/lib/gliederung";
import { kurz, kursFarbe } from "@/lib/farben";
import { steckbriefFuer } from "@/lib/steckbrief";
import { NotenRechner, type FachZeile } from "@/components/NotenRechner";
import { naechstePruefung } from "@/lib/zweittermine";
import { istMitglied } from "@/lib/allowed";
import type { NotenEinstellung } from "./actions";

export const dynamic = "force-dynamic";

/** Notenrechner: Was brauche ich in der Klausur für Note X? (mit Bonuspunkten) */
export default async function Noten() {
  const { supabase, user } = await requireUser();
  const [faecher, { data: termine }, { data: einst }, { data: sims }] = await Promise.all([
    ladeFaecher(supabase).catch(() => []),
    supabase.from("pruefungstermine").select("titel, beginn").eq("angemeldet", true),
    supabase.from("user_settings").select("notenrechner").eq("user_id", user?.id ?? "").maybeSingle(),
    supabase.from("simulationen").select("course_id, note, punkte, gesamt, created_at").eq("user_id", user?.id ?? "").order("created_at", { ascending: false }).limit(50),
  ]);
  const gespeichert = (einst?.notenrechner ?? {}) as Record<string, NotenEinstellung>;
  const zeilen: FachZeile[] = faecher
    .map((f) => {
      const s = steckbriefFuer(f.name);
      if (!s || /finanzmathematik/i.test(f.name)) return null;
      const t = naechstePruefung(f.name, s.portal2, (termine ?? []) as { titel: string; beginn: string | null }[], istMitglied(user));
      const max = Number(s.punkte?.match(/^(\d+)/)?.[1]) || null;
      const bonusFakt = s.klausur.find((k) => k.label === "Bonus")?.wert ?? null;
      const sim = ((sims ?? []) as { course_id: string; note: number; punkte: number; gesamt: number; created_at: string }[]).filter((x) => f.kursIds.includes(x.course_id));
      return {
        name: kurz(f.name),
        farbe: kursFarbe(f.name),
        kursId: f.id,
        klausur: t?.beginn ?? null,
        maxBekannt: max,
        bonusInfo: bonusFakt,
        bestehenInfo: s.klausur.find((k) => /^Bestehen/.test(k.label))?.wert ?? null,
        simulationen: sim.slice(0, 5).map((x) => ({ note: Number(x.note), prozent: Math.round((Number(x.punkte) / Math.max(1, Number(x.gesamt))) * 100), am: x.created_at })),
        einstellung: gespeichert[kurz(f.name)] ?? {},
      };
    })
    .filter((x): x is FachZeile => !!x)
    .sort((a, b) => (a.klausur ?? "9999").localeCompare(b.klausur ?? "9999"));

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href="/lernen" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Lernen</Link>
        <div>
          <h1 className="seitentitel">Notenrechner</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Was brauchst du für deine Wunschnote? Stell Punkte und Bonus ein, der Rest rechnet sich. Deine Werte sieht nur du.
          </p>
        </div>
        <NotenRechner faecher={zeilen} />
        <p className="text-xs text-zinc-400 dark:text-zinc-500">
          Rechnet mit der üblichen Skala: ab 50 % eine 4,0, dann alle 5 % eine Stufe besser, ab 95 % eine 1,0. Die echte Klausur kann etwas anders gestuft sein, ist also eine Schätzung.
          Die Prognose kommt aus deinen Prüfungs-Simulationen.
        </p>
      </main>
    </>
  );
}
