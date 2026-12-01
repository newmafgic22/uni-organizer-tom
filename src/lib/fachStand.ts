import type { ThemaKurz } from "@/lib/gliederung";
import { ladeWiederholen } from "@/lib/wiederholen";

/** Lernstand je Thema: wie viele Fragen sitzen */
export async function ladeStand(supabase: Parameters<typeof ladeWiederholen>[0]) {
  const { status } = await ladeWiederholen(supabase);
  const stand: Record<string, { sitzt: number; n: number }> = {};
  for (const x of status) {
    const q = (stand[x.thema_id] ??= { sitzt: 0, n: 0 });
    q.n++;
    if (x.serie >= 1) q.sitzt++;
  }
  return (liste: ThemaKurz[]) => {
    const s = liste.reduce((a, t) => ({ sitzt: a.sitzt + (stand[t.id]?.sitzt ?? 0), n: a.n + (stand[t.id]?.n ?? 0) }), { sitzt: 0, n: 0 });
    return s.n ? Math.round((s.sitzt / s.n) * 100) : 0;
  };
}
