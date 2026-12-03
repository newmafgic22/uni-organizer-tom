-- Gamification Runde 3: Combo-Bonus, Tagesbox (Glücksrad), Sammel-Items, Wochen-Rückblick
alter table public.spiel_ereignisse drop constraint if exists spiel_ereignisse_art_check;
alter table public.spiel_ereignisse add constraint spiel_ereignisse_art_check
  check (art in ('abzeichen', 'level', 'challenge', 'boss', 'stupser', 'pokal', 'quiz', 'pomodoro', 'simulation', 'rechnen', 'combo', 'box', 'sammel', 'rueckblick', 'event', 'meilenstein'));

-- Funde: Tagesbox-Gewinne (Münzen) und Sammel-Items (inhalt.id), Doppelte geben Münzen
create table if not exists public.spiel_funde (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  art text not null check (art in ('box', 'sammel', 'meilenstein')),
  schluessel text not null,
  inhalt jsonb not null default '{}'::jsonb,
  muenzen int not null default 0 check (muenzen between 0 and 1000),
  created_at timestamptz not null default now(),
  unique (user_id, schluessel)
);
create index if not exists spiel_funde_user_idx on public.spiel_funde (user_id);
alter table public.spiel_funde enable row level security;
drop policy if exists "Gruppe liest Funde" on public.spiel_funde;
create policy "Gruppe liest Funde" on public.spiel_funde for select using (user_id in (select public.gruppe_ids()));
drop policy if exists "eigene Funde" on public.spiel_funde;
create policy "eigene Funde" on public.spiel_funde for insert with check (user_id = auth.uid());
grant select, insert on public.spiel_funde to authenticated;
grant all on public.spiel_funde to service_role;
