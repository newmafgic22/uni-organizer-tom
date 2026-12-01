-- Grafiken im Lernmaterial: Grafik-Lauf je Thema (Lernlauf) und Speicher für Folien-Ausschnitte
alter table public.lernthemen add column if not exists grafik_at timestamptz;
alter table public.lernthemen add column if not exists grafik_versuch timestamptz;
alter table public.lernthemen add column if not exists grafik_info jsonb;

insert into storage.buckets (id, name, public)
values ('grafiken', 'grafiken', false)
on conflict (id) do nothing;
