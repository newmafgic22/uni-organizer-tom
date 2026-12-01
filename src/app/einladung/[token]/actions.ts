"use server";
import { redirect } from "next/navigation";
import { createAdminClient, createClient } from "@/lib/supabase/server";

/** Einladung einlösen: Account mit selbst gewähltem Passwort anlegen, als Mitglied des Besitzers freischalten, einloggen. */
export async function einladungAnnehmen(form: FormData) {
  const token = String(form.get("token") ?? "");
  const neu = String(form.get("neu") ?? "");
  if (neu.length < 8 || neu !== String(form.get("wiederholen") ?? "")) redirect(`/einladung/${token}?status=falsch`);
  const admin = createAdminClient();
  const { data: e } = await admin.from("einladungen").select("email, besitzer, vorname, eingeloest_at").eq("token", token).maybeSingle();
  if (!e || e.eingeloest_at) redirect(`/einladung/${token}`);
  // erst als eingelöst markieren (nur wenn noch offen), damit ein Link nicht zweimal benutzt werden kann
  const { data: frei } = await admin.from("einladungen").update({ eingeloest_at: new Date().toISOString() }).eq("token", token).is("eingeloest_at", null).select("token");
  if (!frei?.length) redirect(`/einladung/${token}`);
  const { error } = await admin.auth.admin.createUser({
    email: e.email,
    password: neu,
    email_confirm: true,
    app_metadata: { besitzer: e.besitzer },
    user_metadata: e.vorname ? { vorname: e.vorname } : {},
  });
  if (error) {
    console.error("createUser:", error.status, error.message);
    await admin.from("einladungen").update({ eingeloest_at: null }).eq("token", token);
    redirect(`/einladung/${token}?status=fehler`);
  }
  const supabase = await createClient();
  const { error: login } = await supabase.auth.signInWithPassword({ email: e.email, password: neu });
  if (login) redirect("/login?modus=passwort");
  redirect("/");
}
