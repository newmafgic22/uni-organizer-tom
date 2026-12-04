import type { User } from "@supabase/supabase-js";

/** Das Nötigste vom eingeloggten Nutzer (steht alles im Login-Token). */
export type Nutzer = Pick<User, "id" | "email" | "app_metadata" | "user_metadata">;

/** Liest den Nutzer aus dem Login-Token. Die Unterschrift wird hier auf dem Server geprüft,
 *  das spart pro Seitenaufruf eine Anfrage an Supabase (bei alten Projekten fragt getClaims selbst nach). */
export async function nutzerAusToken(supabase: { auth: { getClaims: () => Promise<{ data: { claims: Record<string, unknown> } | null; error: unknown }> } }): Promise<Nutzer | null> {
  const { data, error } = await supabase.auth.getClaims();
  const c = data?.claims;
  if (error || !c || typeof c.sub !== "string" || c.is_anonymous === true) return null;
  return {
    id: c.sub,
    email: typeof c.email === "string" ? c.email : undefined,
    app_metadata: (c.app_metadata ?? {}) as User["app_metadata"],
    user_metadata: (c.user_metadata ?? {}) as User["user_metadata"],
  };
}
