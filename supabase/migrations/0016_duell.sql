-- Gemeinsam lernen: Rangliste, "Weiß Fynn das?" und Quizduell zwischen Besitzer (Tom) und Mitgliedern (Fynn).
-- Gruppe = Besitzer + alle Accounts mit app_metadata.besitzer = Besitzer (siehe 0011_mitglieder.sql).
-- Die Antworten bleiben privat (RLS "eigene Antworten"); die Gruppe sieht nur, was diese Funktionen herausgeben.

-- Alle Accounts meiner Gruppe (inkl. mir selbst)
create or replace function public.gruppe_ids() returns setof uuid
language sql stable security definer
set search_path = ''
as $$
  select u.id from auth.users u
  where coalesce(nullif(u.raw_app_meta_data ->> 'besitzer', '')::uuid, u.id) = public.daten_von()
$$;
revoke all on function public.gruppe_ids() from public, anon;
grant execute on function public.gruppe_ids() to authenticated;

-- Namen für die Anzeige (Vorname aus der Einladung; ohne Vorname ergänzt die App den Namen)
create or replace function public.gruppe_mitglieder()
returns table (id uuid, vorname text, email text, besitzer boolean, zuletzt timestamptz)
language sql stable security definer
set search_path = ''
as $$
  select u.id,
         nullif(trim(u.raw_user_meta_data ->> 'vorname'), ''),
         u.email,
         coalesce(u.raw_app_meta_data ->> 'besitzer', '') = '',
         (select max(a.created_at) from public.antworten a where a.user_id = u.id)
  from auth.users u
  where u.id in (select public.gruppe_ids())
$$;
revoke all on function public.gruppe_mitglieder() from public, anon;
grant execute on function public.gruppe_mitglieder() to authenticated;

-- Rangliste: Antworten je Person, Tag (Berlin) und Kurs
create or replace function public.gruppe_tage(p_seit timestamptz)
returns table (user_id uuid, tag date, course_id uuid, richtig int, teilweise int, falsch int)
language sql stable security definer
set search_path = ''
as $$
  select a.user_id, (a.created_at at time zone 'Europe/Berlin')::date, t.course_id,
         count(*) filter (where a.bewertung = 'richtig')::int,
         count(*) filter (where a.bewertung = 'teilweise')::int,
         count(*) filter (where a.bewertung = 'falsch')::int
  from public.antworten a
  join public.lernthemen t on t.id = a.thema_id
  where a.user_id in (select public.gruppe_ids()) and a.created_at >= p_seit
  group by 1, 2, 3
$$;
revoke all on function public.gruppe_tage(timestamptz) from public, anon;
grant execute on function public.gruppe_tage(timestamptz) to authenticated;

create or replace function public.gruppe_lernzeit(p_seit date)
returns table (user_id uuid, tag date, course_id uuid, sekunden int)
language sql stable security definer
set search_path = ''
as $$
  select l.user_id, l.tag, l.course_id, l.sekunden from public.lernzeit l
  where l.user_id in (select public.gruppe_ids()) and l.tag >= p_seit
$$;
revoke all on function public.gruppe_lernzeit(date) from public, anon;
grant execute on function public.gruppe_lernzeit(date) to authenticated;

-- Letzte Bewertung je Person und Frage ("Weiß Fynn das?", Vergleich je Fach, Stärken tauschen).
-- p_themen = null: alle Themen
create or replace function public.gruppe_letzte(p_themen uuid[] default null)
returns table (user_id uuid, thema_id uuid, art text, nr int, bewertung text, created_at timestamptz)
language sql stable security definer
set search_path = ''
as $$
  select distinct on (a.user_id, a.thema_id, a.art, a.nr)
         a.user_id, a.thema_id, a.art, a.nr, a.bewertung, a.created_at
  from public.antworten a
  where a.user_id in (select public.gruppe_ids())
    and (p_themen is null or a.thema_id = any (p_themen))
  order by a.user_id, a.thema_id, a.art, a.nr, a.created_at desc
$$;
revoke all on function public.gruppe_letzte(uuid[]) from public, anon;
grant execute on function public.gruppe_letzte(uuid[]) to authenticated;

-- ---------- Quizduell ----------
create table if not exists public.duelle (
  id uuid primary key default gen_random_uuid(),
  von uuid not null default auth.uid() references auth.users(id) on delete cascade,
  gegen uuid not null references auth.users(id) on delete cascade,
  modus text not null default 'live' check (modus in ('live', 'async')),
  titel text not null default 'Quizduell',
  fragen jsonb not null,                -- [{t: thema_id, n: nr}]
  sekunden int not null default 30 check (sekunden between 10 and 180),
  status text not null default 'offen' check (status in ('offen', 'laeuft', 'fertig', 'abgelehnt', 'abgebrochen')),
  frage int not null default 0,         -- live: aktuelle Frage
  frage_start timestamptz,              -- live: Start der aktuellen Frage
  created_at timestamptz not null default now(),
  fertig_at timestamptz
);
create index if not exists duelle_gegen_idx on public.duelle (gegen, status);
create index if not exists duelle_von_idx on public.duelle (von, status);

create table if not exists public.duell_antworten (
  duell_id uuid not null references public.duelle(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  idx int not null,
  gewaehlt int[],
  ms int,                               -- Antwortzeit in Millisekunden (null = Zeit abgelaufen)
  bewertung text check (bewertung in ('richtig', 'teilweise', 'falsch')),
  punkte int not null default 0,
  bereit boolean not null default false, -- live: bereit für die nächste Frage
  antwort text,                         -- offene Frage: eingetippte Antwort (freiwillig)
  feedback text,                        -- offene Frage: Rückmeldung der KI
  created_at timestamptz not null default now(),
  primary key (duell_id, user_id, idx)
);

alter table public.duelle enable row level security;
alter table public.duell_antworten enable row level security;

drop policy if exists "Duell lesen" on public.duelle;
create policy "Duell lesen" on public.duelle for select using (auth.uid() in (von, gegen));
drop policy if exists "Duell anlegen" on public.duelle;
create policy "Duell anlegen" on public.duelle for insert
  with check (von = auth.uid() and gegen <> auth.uid() and gegen in (select public.gruppe_ids()));
drop policy if exists "Duell ändern" on public.duelle;
create policy "Duell ändern" on public.duelle for update using (auth.uid() in (von, gegen)) with check (auth.uid() in (von, gegen));
drop policy if exists "Duell löschen" on public.duelle;
create policy "Duell löschen" on public.duelle for delete using (auth.uid() = von);

drop policy if exists "Duell-Antworten lesen" on public.duell_antworten;
create policy "Duell-Antworten lesen" on public.duell_antworten for select
  using (exists (select 1 from public.duelle d where d.id = duell_id and auth.uid() in (d.von, d.gegen)));
drop policy if exists "eigene Duell-Antworten" on public.duell_antworten;
create policy "eigene Duell-Antworten" on public.duell_antworten for insert
  with check (user_id = auth.uid() and exists (select 1 from public.duelle d where d.id = duell_id and auth.uid() in (d.von, d.gegen)));
drop policy if exists "eigene Duell-Antworten ändern" on public.duell_antworten;
create policy "eigene Duell-Antworten ändern" on public.duell_antworten for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.duelle, public.duell_antworten to authenticated;
grant all on public.duelle, public.duell_antworten to service_role;

-- Live-Updates (Supabase Realtime) für das Duell
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'duelle') then
    alter publication supabase_realtime add table public.duelle;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'duell_antworten') then
    alter publication supabase_realtime add table public.duell_antworten;
  end if;
end $$;
