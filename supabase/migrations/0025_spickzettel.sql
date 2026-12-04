-- Spickzettel-Vorschlag je Fach (nur wo in der Klausur einer erlaubt ist; Lernlauf schreibt ihn)
alter table public.courses add column if not exists spickzettel jsonb;             -- {bloecke: [{titel, inhalt}]}
alter table public.courses add column if not exists spickzettel_at timestamptz;     -- erledigt
alter table public.courses add column if not exists spickzettel_versuch timestamptz; -- zuletzt abgeholt
