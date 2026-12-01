"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "crypto";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { isAllowedEmail, istFreigegeben } from "@/lib/allowed";

export async function sendeLink(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  // Fremde E-Mails bekommen dieselbe Antwort, damit man nicht raten kann, wer Zugang hat.
  if (!isAllowedEmail(email)) redirect("/login?status=gesendet");
  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;
  // "implicit": der Link traegt die Sitzung selbst und funktioniert daher in jedem Browser
  // und auf jedem Geraet (PKCE ginge nur im Browser, der den Link angefordert hat).
  const supabase = createPlainClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false },
  });
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) {
    console.error("signInWithOtp:", error.status, error.message);
    redirect(`/login?status=${error.status === 429 ? "limit" : "fehler"}`);
  }
  redirect("/login?status=gesendet");
}

function gleich(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Login mit eigenem Passwort (APP_PASSWORT bei Vercel), ohne Mail und ohne Mail-Limit.
 *  Nach einer Aenderung von APP_PASSWORT muss neu deployt werden, sonst gilt das alte Passwort weiter. */
export async function passwortLogin(form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const passwort = String(form.get("passwort") ?? "");
  const soll = process.env.APP_PASSWORT ?? "";
  if (soll.length < 8 || !isAllowedEmail(email) || !gleich(passwort, soll)) {
    // Eigener Account mit eigenem Passwort (z. B. Fynn): normaler Supabase-Passwort-Login
    if (passwort.length >= 8 && (await eigenesPasswort(email, passwort))) redirect("/");
    await new Promise((r) => setTimeout(r, 1000)); // bremst Raten
    redirect("/login?modus=passwort&status=falsch");
  }
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data.properties?.hashed_token) {
    console.error("generateLink:", error?.status, error?.message);
    redirect("/login?modus=passwort&status=fehler");
  }
  const supabase = await createClient();
  const v = await supabase.auth.verifyOtp({ token_hash: data.properties.hashed_token, type: "magiclink" });
  if (v.error) {
    console.error("verifyOtp:", v.error.status, v.error.message);
    redirect("/login?modus=passwort&status=fehler");
  }
  redirect("/");
}

async function eigenesPasswort(email: string, passwort: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: passwort });
  if (error || !data.user) return false;
  if (!istFreigegeben(data.user)) {
    await supabase.auth.signOut();
    return false;
  }
  return true;
}

/** Eigenes Passwort ändern (nur für Accounts mit eigenem Passwort, nicht für das APP_PASSWORT). */
export async function passwortAendern(form: FormData) {
  const neu = String(form.get("neu") ?? "");
  if (neu.length < 8 || neu !== String(form.get("wiederholen") ?? "")) redirect("/einstellungen?passwort=falsch#passwort");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: neu });
  if (error) {
    console.error("updateUser:", error.status, error.message);
    redirect("/einstellungen?passwort=fehler#passwort");
  }
  redirect("/einstellungen?passwort=ok#passwort");
}

export async function abmelden() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
