-- Formelsammlung je Fach (Lernlauf schreibt sie aus den Zusammenfassungen)
alter table public.courses add column if not exists formeln jsonb;          -- {gruppen: [{titel, formeln: [{name, formel, zeichen, wann, falle, beispiel, uebung, thema}]}]}
alter table public.courses add column if not exists formeln_at timestamptz;  -- erledigt
alter table public.courses add column if not exists formeln_versuch timestamptz; -- zuletzt abgeholt
