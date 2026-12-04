import { baueIcs, istKlausur } from "@/lib/ical";
import { anzeigeName } from "@/lib/lernen";
import { ladeTermine } from "@/lib/daten";
import { createAdminClient } from "@/lib/supabase/server";
import { ladeLernplan } from "@/lib/lernplan";
import { besitzerVon } from "@/lib/allowed";
import { klausurWecker, mitFristAlarm } from "@/lib/erinnerungen";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const token = (await params).token.replace(/\.ics$/i, "");
  if (!UUID.test(token)) return new Response("Nicht gefunden", { status: 404 });
  const admin = createAdminClient();
  const { data } = await admin.from("user_settings").select("user_id").eq("feed_token", token).maybeSingle();
  if (!data) return new Response("Nicht gefunden", { status: 404 });

  const jetzt = Date.now();
  const von = new Date(jetzt - 30 * 86400000);
  const bis = new Date(jetzt + 240 * 86400000);
  // Mitglied (z. B. Fynn): eigene Kalender-Quellen und eigener Fortschritt, Kurse/Klausuren vom Besitzer
  const { data: u } = await admin.auth.admin.getUserById(data.user_id);
  const datenId = besitzerVon(u.user) ?? data.user_id;
  const { termine } = await ladeTermine(admin, von, bis, data.user_id, datenId);
  const plan = await ladeLernplan(admin, termine, data.user_id, new Date(), undefined, datenId).catch(() => []);
  // Standard: nur was es sonst nirgends gibt (Lernplan + ILIAS-Fristen). Vorlesungen und Klausuren aus Portal2
  // hat Tom schon als eigenen Uni-Kalender in iCloud, sonst wäre alles doppelt. ?alles=1 liefert alles.
  const alles = new URL(req.url).searchParams.get("alles") === "1";
  const jetztDate = new Date(jetzt);
  // Erinnerungen: ILIAS-Fristen (24 h und 2 h vorher) und je Klausur ein Eintrag am Vorabend plus Mitteilung 2 h vorher.
  // Abschalten geht am iPhone im Kalender-Abo über „Hinweise entfernen“.
  const basis = (alles ? termine : termine.filter((t) => t.quelle === "ilias" || t.quelle === "sonstig")).map((t) => mitFristAlarm(t, jetztDate));
  const wecker = klausurWecker(termine, jetztDate);
  const auswahl = [...basis, ...wecker, ...plan].sort((a, b) => a.start.getTime() - b.start.getTime());
  return new Response(baueIcs(auswahl.map((t) => (istKlausur(t) && t.kategorie !== "Erinnerung" ? { ...t, titel: anzeigeName(t.titel) } : t)), alles ? "Uni-App" : "Uni-App Lernplan"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="uni-app.ics"',
      "Cache-Control": "private, max-age=900",
    },
  });
}
