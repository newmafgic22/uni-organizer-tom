-- Lernfunktionen (03.12.2026): Lern-Timer, Prüfungs-Simulation (allein und gemeinsam), Notenrechner.

-- XP-Ereignisse für die neuen Funktionen erlauben
alter table public.spiel_ereignisse drop constraint if exists spiel_ereignisse_art_check;
alter table public.spiel_ereignisse add constraint spiel_ereignisse_art_check
  check (art in ('abzeichen', 'level', 'challenge', 'boss', 'stupser', 'pokal', 'quiz', 'pomodoro', 'simulation', 'rechnen'));

-- Lern-Timer (Pomodoro): laufende Einheiten sieht die Gruppe („Tom lernt gerade VWL“)
create table if not exists public.lernsessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  fach text,
  start timestamptz not null default now(),
  minuten int not null check (minuten between 1 and 180),
  ende timestamptz,
  status text not null default 'laeuft' check (status in ('laeuft', 'fertig', 'abgebrochen')),
  created_at timestamptz not null default now()
);
create index if not exists lernsessions_user_idx on public.lernsessions (user_id, start desc);
alter table public.lernsessions enable row level security;
drop policy if exists "Gruppe liest Lernsessions" on public.lernsessions;
create policy "Gruppe liest Lernsessions" on public.lernsessions for select using (user_id in (select public.gruppe_ids()));
drop policy if exists "eigene Lernsessions" on public.lernsessions;
create policy "eigene Lernsessions" on public.lernsessions for insert with check (user_id = auth.uid());
drop policy if exists "eigene Lernsessions ändern" on public.lernsessions;
create policy "eigene Lernsessions ändern" on public.lernsessions for update using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.lernsessions to authenticated;
grant all on public.lernsessions to service_role;

-- Gemeinsame Prüfungs-Simulation: gleiche Fragen, gleiche Startzeit für alle in der Gruppe
create table if not exists public.sim_runden (
  id uuid primary key default gen_random_uuid(),
  von uuid not null default auth.uid() references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  karten jsonb not null,          -- [{t: thema_id, n: nr}]
  minuten int not null check (minuten between 1 and 240),
  start_at timestamptz,           -- null = Wartezimmer, sonst Startzeitpunkt für alle
  created_at timestamptz not null default now()
);
alter table public.sim_runden enable row level security;
drop policy if exists "Gruppe Simrunden" on public.sim_runden;
create policy "Gruppe Simrunden" on public.sim_runden for select using (von in (select public.gruppe_ids()));
drop policy if exists "Simrunde anlegen" on public.sim_runden;
create policy "Simrunde anlegen" on public.sim_runden for insert with check (von = auth.uid());
drop policy if exists "Simrunde starten" on public.sim_runden;
create policy "Simrunde starten" on public.sim_runden for update using (von in (select public.gruppe_ids())) with check (von in (select public.gruppe_ids()));
grant select, insert, update on public.sim_runden to authenticated;
grant all on public.sim_runden to service_role;

-- Ergebnisse der Prüfungs-Simulation (Note, Punkte, Antworten je Frage)
create table if not exists public.simulationen (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  runde_id uuid references public.sim_runden(id) on delete set null,
  minuten int not null,
  dauer_sek int not null default 0,
  punkte numeric(6,1) not null,
  gesamt numeric(6,1) not null,
  note numeric(2,1) not null,
  details jsonb not null default '[]'::jsonb, -- [{t, n, b: bewertung}]
  created_at timestamptz not null default now()
);
create index if not exists simulationen_user_idx on public.simulationen (user_id, created_at desc);
alter table public.simulationen enable row level security;
drop policy if exists "Gruppe liest Simulationen" on public.simulationen;
create policy "Gruppe liest Simulationen" on public.simulationen for select using (user_id in (select public.gruppe_ids()));
drop policy if exists "eigene Simulationen" on public.simulationen;
create policy "eigene Simulationen" on public.simulationen for insert with check (user_id = auth.uid());
grant select, insert on public.simulationen to authenticated;
grant all on public.simulationen to service_role;

-- Notenrechner: Bonuspunkte, Maximalpunkte und Wunschnote je Fach (privat, in den eigenen Einstellungen)
alter table public.user_settings add column if not exists notenrechner jsonb not null default '{}'::jsonb;

-- Live-Updates (Wartezimmer der gemeinsamen Simulation, „lernt gerade“)
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'sim_runden') then
    alter publication supabase_realtime add table public.sim_runden;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'lernsessions') then
    alter publication supabase_realtime add table public.lernsessions;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'simulationen') then
    alter publication supabase_realtime add table public.simulationen;
  end if;
end $$;
