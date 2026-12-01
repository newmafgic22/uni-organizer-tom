import { createAdminClient } from "@/lib/supabase/server";
import { einladungAnnehmen } from "./actions";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Einladung({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ status?: string }> }) {
  const { token } = await params;
  const { status } = await searchParams;
  const e = UUID.test(token)
    ? (await createAdminClient().from("einladungen").select("email, vorname, eingeloest_at").eq("token", token).maybeSingle()).data
    : null;
  const input = "eingabe";
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-4 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-accent-500 to-violet-500 text-2xl font-bold text-white shadow-sm">U</span>
        <h1 className="text-2xl font-semibold tracking-tight">{e?.vorname ? `Hi ${e.vorname}!` : "Willkommen!"}</h1>
      </div>
      {!e ? (
        <p className="karte text-center text-sm text-zinc-500">Dieser Einladungslink ist ungültig.</p>
      ) : e.eingeloest_at ? (
        <div className="karte flex flex-col gap-3 text-center text-sm">
          <p>Dein Account ist schon eingerichtet.</p>
          <a href="/login?modus=passwort" className="knopf">Zum Login</a>
        </div>
      ) : (
        <form action={einladungAnnehmen} className="karte flex flex-col gap-3">
          <p className="text-sm text-zinc-500">Du wurdest zum Uni-Organizer eingeladen. Leg dir ein Passwort fest, dann geht&apos;s los.</p>
          <input type="hidden" name="token" value={token} />
          <label className="text-sm font-medium" htmlFor="email">E-Mail</label>
          <input id="email" value={e.email} readOnly className={`${input} text-zinc-500`} autoComplete="username" />
          <label className="text-sm font-medium" htmlFor="neu">Passwort (mind. 8 Zeichen)</label>
          <input id="neu" name="neu" type="password" required minLength={8} autoComplete="new-password" className={input} />
          <label className="text-sm font-medium" htmlFor="wiederholen">Passwort wiederholen</label>
          <input id="wiederholen" name="wiederholen" type="password" required minLength={8} autoComplete="new-password" className={input} />
          {status === "falsch" && <p className="text-sm text-red-600">Die Passwörter stimmen nicht überein oder sind kürzer als 8 Zeichen.</p>}
          {status === "fehler" && <p className="text-sm text-red-600">Hat nicht geklappt, bitte nochmal versuchen.</p>}
          <button className="knopf">Account erstellen</button>
        </form>
      )}
    </main>
  );
}
