// Lädt die Ergebnisse einer echten Klausur für den Vergleich in der Gruppe. Nur auf dem Server benutzen.
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/server";
import { ladeMitglieder } from "@/lib/gruppeDaten";
import { ladeSims } from "@/lib/simVerlaufDaten";
import { eintragSchluessel, leseEintrag, vergleichSpalten, type AuswertKlausur } from "@/lib/klausurAuswertung";
import type { Eintrag } from "@/lib/gvwlKlausur2026";

/**
 * Einstellungen sind in der Datenbank nur für die eigene Person lesbar. Freigegebene Klausur-Einträge der Gruppe kommen
 * deshalb über den Admin-Zugang, gefiltert auf Gruppenmitglieder. Nach außen gehen nur Punkte, nie die Antworten.
 */
export async function ladeKlausurVergleich(supabase: SupabaseClient, ichId: string, k: AuswertKlausur) {
  const [mitglieder, sims] = await Promise.all([ladeMitglieder(supabase, ichId), ladeSims(supabase)]);
  const personen = mitglieder.length ? mitglieder : [{ id: ichId, name: "Du", ich: true, besitzer: true, zuletzt: null }];
  const { data, error } = await createAdminClient()
    .from("user_settings")
    .select(`user_id, eintrag:notenrechner->"${eintragSchluessel(k.id)}"`)
    .in("user_id", personen.map((p) => p.id));
  if (error) console.error("Klausur-Vergleich nicht geladen:", error.message);
  const eintraege = new Map<string, Eintrag>(
    ((data ?? []) as unknown as { user_id: string; eintrag: unknown }[]).map((z) => [z.user_id, leseEintrag(k, { [eintragSchluessel(k.id)]: z.eintrag })]),
  );
  return { personen, spalten: vergleichSpalten(k, ichId, personen, eintraege, sims) };
}
