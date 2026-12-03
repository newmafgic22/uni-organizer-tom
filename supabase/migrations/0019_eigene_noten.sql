-- Noten von Hand (z. B. Fynn ohne Portal2-Sync, oder Fächer, die nicht in der App sind). Privat: nur die eigenen.
create table if not exists public.eigene_noten (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titel text not null check (length(titel) between 1 and 120),
  note numeric(2,1) not null check (note between 1.0 and 5.0),
  ects numeric(4,1) not null check (ects > 0 and ects <= 60),
  created_at timestamptz not null default now()
);
alter table public.eigene_noten enable row level security;
drop policy if exists "eigene Noten" on public.eigene_noten;
create policy "eigene Noten" on public.eigene_noten for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.eigene_noten to authenticated;
grant all on public.eigene_noten to service_role;

-- Noten für die Gruppe freigeben (Standard: aus). Dann sieht der andere sie im Duell-Bereich (Notenvergleich).
alter table public.user_settings add column if not exists noten_teilen boolean not null default false;

create or replace function public.gruppe_noten()
returns table (user_id uuid, titel text, note numeric, ects numeric)
language sql stable security definer
set search_path = ''
as $$
  select p.user_id, p.titel, p.note, coalesce(p.ects, 0)
  from public.pruefungen p
  join public.user_settings s on s.user_id = p.user_id and s.noten_teilen
  where p.user_id in (select public.gruppe_ids()) and p.note is not null and p.nummer like '%-P'
  union all
  select n.user_id, n.titel, n.note, n.ects
  from public.eigene_noten n
  join public.user_settings s on s.user_id = n.user_id and s.noten_teilen
  where n.user_id in (select public.gruppe_ids())
$$;
revoke all on function public.gruppe_noten() from public, anon;
grant execute on function public.gruppe_noten() to authenticated;

-- Wer teilt? (für "nicht freigegeben"-Hinweis)
create or replace function public.gruppe_noten_teilen()
returns table (user_id uuid, teilt boolean)
language sql stable security definer
set search_path = ''
as $$
  select s.user_id, s.noten_teilen from public.user_settings s where s.user_id in (select public.gruppe_ids())
$$;
revoke all on function public.gruppe_noten_teilen() from public, anon;
grant execute on function public.gruppe_noten_teilen() to authenticated;
