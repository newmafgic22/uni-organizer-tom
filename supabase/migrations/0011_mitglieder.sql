-- Eigene Accounts für Kommilitonen (z. B. Fynn): eigener Login und eigener Fortschritt,
-- aber Kurse, Material, Lernmaterial, Links und Klausurtermine werden live vom Besitzer (Tom) mitgelesen.
-- Wer Mitglied ist, steht in auth.users.raw_app_meta_data -> 'besitzer' (uuid des Besitzers);
-- app_metadata kann nur per Admin/SQL gesetzt werden, nicht vom Nutzer selbst.

-- Wessen Inhalte sieht der eingeloggte Nutzer? Mitglied: die des Besitzers, sonst die eigenen.
create or replace function public.daten_von() returns uuid
language sql stable
set search_path = ''
as $$
  select coalesce(nullif(auth.jwt() -> 'app_metadata' ->> 'besitzer', '')::uuid, auth.uid())
$$;

-- Lesen zusätzlich erlaubt (Schreiben bleibt beim Besitzer: die bestehenden "eigene …"-Regeln gelten weiter)
drop policy if exists "geteilt lesen" on public.courses;
create policy "geteilt lesen" on public.courses for select using (user_id = (select public.daten_von()));
drop policy if exists "geteilt lesen" on public.materials;
create policy "geteilt lesen" on public.materials for select using (user_id = (select public.daten_von()));
drop policy if exists "geteilt lesen" on public.lernthemen;
create policy "geteilt lesen" on public.lernthemen for select using (user_id = (select public.daten_von()));
drop policy if exists "geteilt lesen" on public.links;
create policy "geteilt lesen" on public.links for select using (user_id = (select public.daten_von()));

-- Prüfungstermine ohne Noten: Mitglieder sehen die Klausurtermine des Besitzers, aber nicht seine Noten.
create or replace view public.pruefungstermine as
  select user_id, nummer, titel, beginn, ende, raum, form, angemeldet
  from public.pruefungen
  where user_id = (select public.daten_von());
revoke all on public.pruefungstermine from anon;
grant select on public.pruefungstermine to authenticated;

-- Willkommens-Tour: einmal pro Account; bestehende Accounts (Tom) haben sie schon "gesehen"
alter table public.user_settings add column if not exists hilfe_gesehen boolean not null default false;
update public.user_settings set hilfe_gesehen = true;

-- Einladungslinks: /einladung/<token> legt den Account an, das Passwort wählt die eingeladene Person selbst.
create table if not exists public.einladungen (
  token uuid primary key default gen_random_uuid(),
  email text not null,
  besitzer uuid not null references auth.users(id) on delete cascade,
  vorname text,
  created_at timestamptz not null default now(),
  eingeloest_at timestamptz
);
alter table public.einladungen enable row level security; -- keine Regeln: nur der Server (service_role) liest sie
grant all on public.einladungen to service_role;
