import type { User } from "@supabase/supabase-js";

export function isAllowedEmail(email: string | null | undefined) {
  const list = (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (list.length === 0) return false;
  return !!email && list.includes(email.trim().toLowerCase());
}

/** Mitglied = eigener Account, der Kurse, Material und Lernmaterial des Besitzers (Tom) mitliest.
 *  Steht in app_metadata.besitzer (kann nur per Admin/SQL gesetzt werden, nicht vom Nutzer selbst). */
export function besitzerVon(user: Pick<User, "app_metadata"> | null | undefined): string | null {
  const b = user?.app_metadata?.besitzer;
  return typeof b === "string" && b.length > 0 ? b : null;
}

export function istMitglied(user: Pick<User, "app_metadata"> | null | undefined) {
  return besitzerVon(user) !== null;
}

/** Darf die App benutzen: Besitzer (ALLOWED_EMAILS) oder freigeschaltetes Mitglied. */
export function istFreigegeben(user: Pick<User, "email" | "app_metadata"> | null | undefined) {
  return !!user && (isAllowedEmail(user.email) || istMitglied(user));
}

/** Anzeigename für die Begrüßung */
export function vorname(user: Pick<User, "email" | "app_metadata" | "user_metadata"> | null | undefined) {
  const n = user?.user_metadata?.vorname;
  if (typeof n === "string" && n.trim()) return n.trim();
  if (!istMitglied(user)) return "Tom";
  const teil = (user?.email ?? "").split("@")[0].split(/[._-]/)[0];
  return teil ? teil[0].toUpperCase() + teil.slice(1) : "";
}
