-- Glossar: Fachbegriffe über alle Kurse (ein Begriff einmal, mit den Fächern, in denen er vorkommt).
-- Der Lernlauf schreibt die Einträge (Claude-Abo), die App verlinkt die Begriffe in Zusammenfassungen.
-- Mitglieder (Fynn) lesen das Glossar des Besitzers mit (wie Lernmaterial).
-- Im Supabase-Dashboard unter "SQL Editor" einfügen und "Run" klicken (mehrfach ausführbar).
create table if not exists public.glossar (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text not null,
  begriff text not null,
  synonyme text[] not null default '{}',   -- Abkürzungen, andere Schreibweisen, unregelmäßige Mehrzahl
  kurz text not null,                       -- 1–2 Sätze für die Vorschau-Karte
  definition text not null,                 -- Markdown für die Begriffsseite
  faecher jsonb not null default '[]',      -- [{fach: "VWL", zusatz?: "Bedeutung speziell in diesem Fach"}]
  themen uuid[] not null default '{}',      -- Lernthemen, aus denen der Begriff stammt
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, slug)
);

alter table public.glossar enable row level security;
drop policy if exists "eigenes Glossar" on public.glossar;
create policy "eigenes Glossar" on public.glossar
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "geteilt lesen" on public.glossar;
create policy "geteilt lesen" on public.glossar for select using (user_id = (select public.daten_von()));
grant select, insert, update, delete on public.glossar to authenticated;
grant all on public.glossar to service_role;

-- Welche Themen hat der Lernlauf schon nach Begriffen durchsucht?
alter table public.lernthemen add column if not exists glossar_at timestamptz;      -- erledigt
alter table public.lernthemen add column if not exists glossar_versuch timestamptz; -- zuletzt abgeholt (nach Fehlern frühestens 6 h später wieder)
