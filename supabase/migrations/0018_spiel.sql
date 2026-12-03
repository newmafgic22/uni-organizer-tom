-- Gamification: Level, Abzeichen-Stufen, Wochen-Challenges, Tages-Quiz, Aktivitäts-Feed, Anstupsen, Klausur-Bosse, Profil.
-- Alles Gruppen-Lesen läuft über public.gruppe_ids() (siehe 0016_duell.sql).

-- Wie viele Katalogfragen sitzen (letzte Bewertung = gewusst) je Person und Thema; "heute" = davon heute bestätigt
create or replace function public.gruppe_sitzt()
returns table (user_id uuid, thema_id uuid, sitzt int, heute int)
language sql stable security definer
set search_path = ''
as $$
  select l.user_id, l.thema_id,
         count(*) filter (where l.bewertung = 'richtig')::int,
         count(*) filter (where l.bewertung = 'richtig' and (l.created_at at time zone 'Europe/Berlin')::date = (now() at time zone 'Europe/Berlin')::date)::int
  from (
    select distinct on (a.user_id, a.thema_id, a.nr) a.user_id, a.thema_id, a.bewertung, a.created_at
    from public.antworten a
    where a.user_id in (select public.gruppe_ids()) and a.art = 'katalog'
    order by a.user_id, a.thema_id, a.nr, a.created_at desc
  ) l
  group by 1, 2
$$;
revoke all on function public.gruppe_sitzt() from public, anon;
grant execute on function public.gruppe_sitzt() to authenticated;

-- Ereignisse: freigeschaltete Abzeichen-Stufen, Level-Aufstiege, Challenges, Boss-Herzen, Stupser.
-- schluessel verhindert Doppelte (z. B. "abz:nacht:3"); gesehen = Einblendung schon gezeigt; feed = im Aktivitäts-Feed zeigen.
create table if not exists public.spiel_ereignisse (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  art text not null check (art in ('abzeichen', 'level', 'challenge', 'boss', 'stupser', 'pokal', 'quiz')),
  schluessel text not null,
  emoji text not null default '✨',
  titel text not null,
  text text,
  xp int not null default 0,
  an uuid references auth.users(id) on delete cascade,
  gesehen boolean not null default false,
  feed boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, schluessel)
);
create index if not exists spiel_ereignisse_an_idx on public.spiel_ereignisse (an, gesehen);
create index if not exists spiel_ereignisse_zeit_idx on public.spiel_ereignisse (created_at desc);
alter table public.spiel_ereignisse enable row level security;
drop policy if exists "Gruppe liest Ereignisse" on public.spiel_ereignisse;
create policy "Gruppe liest Ereignisse" on public.spiel_ereignisse for select using (user_id in (select public.gruppe_ids()));
drop policy if exists "eigene Ereignisse" on public.spiel_ereignisse;
create policy "eigene Ereignisse" on public.spiel_ereignisse for insert
  with check (user_id = auth.uid() and (an is null or an in (select public.gruppe_ids())));
drop policy if exists "eigene Ereignisse ändern" on public.spiel_ereignisse;
create policy "eigene Ereignisse ändern" on public.spiel_ereignisse for update
  using (user_id = auth.uid() or an = auth.uid()) with check (user_id = auth.uid() or an = auth.uid());
grant select, insert, update on public.spiel_ereignisse to authenticated;
grant all on public.spiel_ereignisse to service_role;

-- Tages-Quiz: dieselben 3 Fragen für die ganze Gruppe (wer zuerst öffnet, legt sie fest)
create table if not exists public.tagesquiz_fragen (
  besitzer uuid not null references auth.users(id) on delete cascade,
  tag date not null,
  fragen jsonb not null,
  primary key (besitzer, tag)
);
alter table public.tagesquiz_fragen enable row level security;
drop policy if exists "Gruppe Tagesfragen" on public.tagesquiz_fragen;
create policy "Gruppe Tagesfragen" on public.tagesquiz_fragen for all
  using (besitzer = (select public.daten_von())) with check (besitzer = (select public.daten_von()));
grant select, insert on public.tagesquiz_fragen to authenticated;
grant all on public.tagesquiz_fragen to service_role;

create table if not exists public.tagesquiz (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tag date not null,
  antworten jsonb not null default '[]'::jsonb, -- [{b: bewertung, ms, g: [gewählt]}]
  punkte int not null default 0,
  ms int not null default 0,
  fertig boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, tag)
);
alter table public.tagesquiz enable row level security;
drop policy if exists "Gruppe liest Tagesquiz" on public.tagesquiz;
create policy "Gruppe liest Tagesquiz" on public.tagesquiz for select using (user_id in (select public.gruppe_ids()));
drop policy if exists "eigenes Tagesquiz" on public.tagesquiz;
create policy "eigenes Tagesquiz" on public.tagesquiz for insert with check (user_id = auth.uid());
drop policy if exists "eigenes Tagesquiz ändern" on public.tagesquiz;
create policy "eigenes Tagesquiz ändern" on public.tagesquiz for update using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.tagesquiz to authenticated;
grant all on public.tagesquiz to service_role;

-- Profil-Anpassungen (Emoji, Farbe, Rahmen, Titel), für die Gruppe sichtbar
alter table public.user_settings add column if not exists profil jsonb not null default '{}'::jsonb;
create or replace function public.gruppe_profile()
returns table (id uuid, profil jsonb)
language sql stable security definer
set search_path = ''
as $$
  select s.user_id, s.profil from public.user_settings s where s.user_id in (select public.gruppe_ids())
$$;
revoke all on function public.gruppe_profile() from public, anon;
grant execute on function public.gruppe_profile() to authenticated;

-- Live: Stupser und neue Ereignisse sofort einblenden
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'spiel_ereignisse') then
    alter publication supabase_realtime add table public.spiel_ereignisse;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'tagesquiz') then
    alter publication supabase_realtime add table public.tagesquiz;
  end if;
end $$;
