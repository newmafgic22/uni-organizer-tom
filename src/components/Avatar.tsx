/** Farbe je Person: ich immer Indigo, die anderen fest nach Reihenfolge */
export const PERSONEN_FARBEN = ["#6366f1", "#f97316", "#10b981", "#ec4899", "#0ea5e9"];

export function Avatar({ name, farbe, groesse = 36, online = false }: { name: string; farbe: string; groesse?: number; online?: boolean }) {
  return (
    <span className="relative inline-grid shrink-0 place-items-center rounded-full font-bold text-white shadow-sm" style={{ width: groesse, height: groesse, background: farbe, fontSize: groesse / 2.3 }}>
      {(name[0] ?? "?").toUpperCase()}
      {online && (
        <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 dark:border-zinc-900" title="lernt gerade" />
      )}
    </span>
  );
}
