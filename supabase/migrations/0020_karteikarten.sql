-- Karteikarten: Fachbegriffe (Glossar), KI-Karten je Thema (Lernlauf) und eigene Karten (Tom, Fynn).
-- Lernkartei je Person über karten_antworten; zählt für XP, Rangliste, Abzeichen und Tagesziel.
-- Im Supabase-Dashboard unter "SQL Editor" einfügen und "Run" klicken (mehrfach ausführbar).

-- KI-Karten je Lernthema: [{vorne, hinten}]
alter table public.lernthemen add column if not exists karten jsonb;
alter table public.lernthemen add column if not exists karten_at timestamptz;      -- erledigt
alter table public.lernthemen add column if not exists karten_versuch timestamptz; -- zuletzt abgeholt (nach Fehlern frühestens 6 h später wieder)

-- Eigene Karten: die ganze Gruppe sieht sie, ändern nur wer sie geschrieben hat
create table if not exists public.eigene_karten (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  vorne text not null check (length(vorne) between 1 and 2000),
  hinten text not null check (length(hinten) between 1 and 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.eigene_karten enable row level security;
drop policy if exists "gruppe lesen" on public.eigene_karten;
create policy "gruppe lesen" on public.eigene_karten for select using (user_id in (select public.gruppe_ids()));
drop policy if exists "eigene schreiben" on public.eigene_karten;
create policy "eigene schreiben" on public.eigene_karten for insert with check (auth.uid() = user_id);
drop policy if exists "eigene aendern" on public.eigene_karten;
create policy "eigene aendern" on public.eigene_karten for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "eigene loeschen" on public.eigene_karten;
create policy "eigene loeschen" on public.eigene_karten for delete using (auth.uid() = user_id);
grant select, insert, update, delete on public.eigene_karten to authenticated;
grant all on public.eigene_karten to service_role;

-- Antworten beim Karteikarten-Lernen (privat je Person)
-- schluessel: "begriff:<slug>", "ki:<thema-id>:<nr>", "eigen:<karten-id>"
create table if not exists public.karten_antworten (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  quelle text not null check (quelle in ('begriff', 'ki', 'eigen')),
  schluessel text not null,
  bewertung text not null check (bewertung in ('richtig', 'teilweise', 'falsch')),
  created_at timestamptz not null default now()
);
create index if not exists karten_antworten_user_idx on public.karten_antworten (user_id, created_at);
alter table public.karten_antworten enable row level security;
drop policy if exists "eigene Kartenantworten" on public.karten_antworten;
create policy "eigene Kartenantworten" on public.karten_antworten
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.karten_antworten to authenticated;
grant all on public.karten_antworten to service_role;

-- Rangliste/XP: Karteikarten zählen wie Fragen
create or replace function public.gruppe_tage(p_seit timestamptz)
returns table (user_id uuid, tag date, course_id uuid, richtig int, teilweise int, falsch int)
language sql stable security definer
set search_path = ''
as $$
  select x.user_id, x.tag, x.course_id, sum(x.r)::int, sum(x.tw)::int, sum(x.f)::int
  from (
    select a.user_id, (a.created_at at time zone 'Europe/Berlin')::date as tag, t.course_id,
           (a.bewertung = 'richtig')::int as r, (a.bewertung = 'teilweise')::int as tw, (a.bewertung = 'falsch')::int as f
    from public.antworten a
    join public.lernthemen t on t.id = a.thema_id
    where a.user_id in (select public.gruppe_ids()) and a.created_at >= p_seit
    union all
    select k.user_id, (k.created_at at time zone 'Europe/Berlin')::date, k.course_id,
           (k.bewertung = 'richtig')::int, (k.bewertung = 'teilweise')::int, (k.bewertung = 'falsch')::int
    from public.karten_antworten k
    where k.user_id in (select public.gruppe_ids()) and k.created_at >= p_seit
  ) x
  group by 1, 2, 3
$$;
revoke all on function public.gruppe_tage(timestamptz) from public, anon;
grant execute on function public.gruppe_tage(timestamptz) to authenticated;

-- Abzeichen "Nachteule" / "Frühaufsteher": Karteikarten zählen mit
create or replace function public.gruppe_stunden()
returns table (user_id uuid, stunde int, anzahl int)
language sql stable security definer
set search_path = ''
as $$
  select x.user_id, x.stunde, count(*)::int
  from (
    select a.user_id, extract(hour from a.created_at at time zone 'Europe/Berlin')::int as stunde
    from public.antworten a where a.user_id in (select public.gruppe_ids())
    union all
    select k.user_id, extract(hour from k.created_at at time zone 'Europe/Berlin')::int
    from public.karten_antworten k where k.user_id in (select public.gruppe_ids())
  ) x
  group by 1, 2
$$;
revoke all on function public.gruppe_stunden() from public, anon;
grant execute on function public.gruppe_stunden() to authenticated;
