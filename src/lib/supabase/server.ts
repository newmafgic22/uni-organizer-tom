import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";
import { nutzerAusToken } from "@/lib/supabase/token";
export type { Nutzer } from "@/lib/supabase/token";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // in Server Components nicht erlaubt; Middleware erneuert die Session
          }
        },
      },
    },
  );
}

/** Admin-Client fuer den Kalender-Feed (ohne Login). Nur serverseitig benutzen. */
export function createAdminClient() {
  return createPlainClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );
}

/** Pro Seitenaufruf nur einmal ausgeführt, egal wie viele Bausteine fragen. */
export const requireUser = cache(async () => {
  const supabase = await createClient();
  const user = await nutzerAusToken(supabase).catch(() => null);
  return { supabase, user };
});
