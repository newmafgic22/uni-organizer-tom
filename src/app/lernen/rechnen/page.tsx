import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/supabase/server";
import { fachVon, ladeFaecher } from "@/lib/gliederung";
import { kurz } from "@/lib/farben";
import { kurzTitel, type Aufgabe, type KatalogFrage } from "@/lib/lernen";
import { pruefeFormeln } from "@/lib/formeln";
import { istUebungsTitel } from "@/lib/altklausur";
import { textHtml } from "@/lib/markdown";
import { RechenTrainer, type RechenAufgabe } from "@/components/RechenTrainer";

export const dynamic = "force-dynamic";

/** Sieht nach Rechnen aus: Zahlen in der Lösung und ein Rechenweg oder Rechenzeichen */
const istRechnung = (loesung: string, schritte?: string[]) => /\d/.test(loesung) && (!!schritte?.length || /[=+×·*/^]|\\frac/.test(loesung));

/** Rechenaufgaben-Trainer: Rechenweg eintippen, KI prüft Schritt für Schritt, neue Zahlen auf Knopfdruck */
export default async function Rechnen({ searchParams }: { searchParams: Promise<{ kurs?: string; formel?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireUser();
  const faecher = await ladeFaecher(supabase).catch(() => []);
  const fach = sp.kurs ? fachVon(faecher, sp.kurs) : undefined;
  if (!fach) notFound();

  const [{ data: kurse }, { data: themen }] = await Promise.all([
    supabase.from("courses").select("id, formeln").in("id", fach.kursIds),
    supabase.from("lernthemen").select("id, titel, art, katalog, aufgaben").in("course_id", fach.kursIds).eq("status", "fertig"),
  ]);
  const liste: RechenAufgabe[] = [];
  const h = (a: { aufgabe: string; schritte: string[]; ergebnis: string }) => ({ aufgabe: textHtml(a.aufgabe), schritte: a.schritte.map((s) => textHtml(s)), ergebnis: textHtml(a.ergebnis) });

  // 1. Übungen aus der Formelsammlung
  for (const k of kurse ?? []) {
    const f = pruefeFormeln(k.formeln);
    f?.gruppen.forEach((g, gi) =>
      g.formeln.forEach((x, fi) => {
        if (!x.uebung) return;
        const a = { aufgabe: x.uebung.aufgabe, schritte: x.uebung.schritte, ergebnis: x.uebung.ergebnis };
        liste.push({ id: `f-${gi}-${fi}`, quelle: "formel", titel: x.name, gruppe: g.titel, ...a, h: { ...h(a), formel: textHtml(`$${x.formel}$`) }, ref: null, themaId: x.thema });
      }),
    );
  }
  // 2. Übungsaufgaben der Vorlesungen, 3. Rechenaufgaben aus Altklausuren
  for (const t of themen ?? []) {
    const titel = kurzTitel(t.titel);
    if (t.art === "altklausur") {
      ((t.katalog ?? []) as KatalogFrage[]).forEach((k, n) => {
        if (k.optionen?.length && !/\d/.test(k.frage)) return;
        if (!istRechnung(k.antwort + (k.optionen?.map((o) => o.text).join(" ") ?? ""), k.schritte)) return;
        // Multiple Choice: Antwortmöglichkeiten mit in die Aufgabe, Ergebnis = richtige Option(en)
        const buchst = (i: number) => String.fromCharCode(65 + i);
        const opts = k.optionen?.length ? `\n\n${k.optionen.map((o, i) => `**${buchst(i)})** ${o.text}`).join("\n")}` : "";
        const richtig = k.optionen?.map((o, i) => (o.richtig ? `${buchst(i)}) ${o.text}` : "")).filter(Boolean).join("; ");
        const a = { aufgabe: k.frage + opts, schritte: k.schritte ?? [], ergebnis: richtig ? `${richtig}${k.antwort ? `\n\n${k.antwort}` : ""}` : k.antwort };
        liste.push({ id: `k-${t.id}-${n}`, quelle: istUebungsTitel(t.titel) ? "uebung" : "altklausur", titel: k.quelle ?? titel, gruppe: titel, ...a, h: h(a), ref: { t: t.id, art: "katalog", n, afb: k.afb }, themaId: k.stelle_thema ?? t.id });
      });
    } else {
      ((t.aufgaben ?? []) as Aufgabe[]).forEach((x, n) => {
        if (!istRechnung(x.loesung, x.schritte)) return;
        const a = { aufgabe: x.aufgabe, schritte: x.schritte ?? [], ergebnis: x.loesung };
        liste.push({ id: `a-${t.id}-${n}`, quelle: "uebung", titel, gruppe: titel, ...a, h: h(a), ref: { t: t.id, art: "aufgabe", n, afb: x.afb }, themaId: t.id });
      });
    }
  }

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-10 flex flex-col gap-4 sm:gap-5">
        <Link href={`/lernen/formeln?kurs=${fach.id}`} className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">← Formelsammlung</Link>
        <div>
          <h1 className="seitentitel">Rechentrainer {kurz(fach.name)}</h1>
          <p className="mt-1 text-sm text-zinc-500">Rechne auf Papier oder tipp deinen Rechenweg Zeile für Zeile ein. Die KI prüft jeden Schritt, und mit „Neue Zahlen“ bekommst du dieselbe Aufgabe nochmal anders.</p>
        </div>
        {liste.length ? (
          <RechenTrainer aufgaben={liste.slice(0, 400)} fach={kurz(fach.name)} start={sp.formel ? `f-${sp.formel}` : undefined} />
        ) : (
          <p className="karte text-sm text-zinc-500">Für {kurz(fach.name)} gibt es noch keine Rechenaufgaben. Die Formelsammlung wird gerade erstellt, schau später nochmal rein.</p>
        )}
      </main>
    </>
  );
}
