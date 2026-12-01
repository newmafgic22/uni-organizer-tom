-- Verbesserungen 30.11.2026: Altklausuren als eigene Themen, Fragen melden, Lernzeit, Tagesziel
-- Im Supabase-Dashboard unter "SQL Editor" einfügen und "Run" klicken (mehrfach ausführbar).

-- Lernthema aus Vorlesung (Standard) oder aus einer Altklausur
alter table public.lernthemen add column if not exists art text not null default 'vorlesung';
alter table public.lernthemen drop constraint if exists lernthemen_art_check;
alter table public.lernthemen add constraint lernthemen_art_check check (art in ('vorlesung', 'altklausur'));

-- "Frage ist falsch oder unklar": der Lernlauf korrigiert gemeldete Fragen
create table if not exists public.meldungen (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  thema_id uuid not null references public.lernthemen(id) on delete cascade,
  art text not null default 'katalog' check (art in ('katalog', 'aufgabe')),
  nr int not null,
  text text,
  status text not null default 'offen' check (status in ('offen', 'laeuft', 'erledigt', 'abgelehnt')),
  antwort text,
  created_at timestamptz not null default now(),
  erledigt_at timestamptz
);
create index if not exists meldungen_status_idx on public.meldungen (status);
alter table public.meldungen enable row level security;
drop policy if exists "eigene Meldungen" on public.meldungen;
create policy "eigene Meldungen" on public.meldungen
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.meldungen to authenticated;
grant all on public.meldungen to service_role;

-- Lernzeit je Tag und Kurs (Sekunden), Grundlage für Lernzeit-Anzeige und Prognose
create table if not exists public.lernzeit (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tag date not null,
  course_id uuid not null references public.courses(id) on delete cascade,
  sekunden int not null default 0,
  primary key (user_id, tag, course_id)
);
alter table public.lernzeit enable row level security;
drop policy if exists "eigene Lernzeit" on public.lernzeit;
create policy "eigene Lernzeit" on public.lernzeit
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.lernzeit to authenticated;
grant all on public.lernzeit to service_role;

create or replace function public.lernzeit_plus(p_kurs uuid, p_sek int)
returns void language sql security invoker as $$
  insert into public.lernzeit (user_id, tag, course_id, sekunden)
  values (auth.uid(), (now() at time zone 'Europe/Berlin')::date, p_kurs, least(greatest(p_sek, 0), 600))
  on conflict (user_id, tag, course_id) do update set sekunden = public.lernzeit.sekunden + excluded.sekunden;
$$;
grant execute on function public.lernzeit_plus(uuid, int) to authenticated;

-- Tagesziel (Fragen pro Tag)
alter table public.user_settings add column if not exists tagesziel int not null default 30;
