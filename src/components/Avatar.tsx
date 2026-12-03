import { rahmenStil, type Profil } from "@/lib/spiel";

/** Farbe je Person: ich immer Indigo, die anderen fest nach Reihenfolge */
export const PERSONEN_FARBEN = ["#6366f1", "#f97316", "#10b981", "#ec4899", "#0ea5e9"];

/** Avatar mit Anfangsbuchstabe oder freigeschaltetem Emoji, optional mit Rahmen (Profil-Anpassung) */
export function Avatar({ name, farbe, groesse = 36, online = false, profil }: { name: string; farbe: string; groesse?: number; online?: boolean; profil?: Profil | null }) {
  const rahmen = rahmenStil(profil?.rahmen);
  const kern = (
    <span
      className="relative inline-grid shrink-0 place-items-center rounded-full font-bold text-white shadow-sm"
      style={{ width: groesse, height: groesse, background: profil?.farbe || farbe, fontSize: profil?.emoji ? groesse / 1.9 : groesse / 2.3 }}
    >
      {profil?.emoji || (name[0] ?? "?").toUpperCase()}
      {online && !rahmen && (
        <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-zinc-900" title="lernt gerade" />
      )}
    </span>
  );
  if (!rahmen) return kern;
  const rand = Math.max(2, Math.round(groesse / 14));
  return (
    <span className="relative inline-grid shrink-0 place-items-center rounded-full" style={{ padding: rand, background: rahmen }}>
      {kern}
      {online && <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-zinc-900" title="lernt gerade" />}
    </span>
  );
}

