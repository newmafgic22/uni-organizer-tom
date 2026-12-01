-- „Was ist neu“-Fenster: pro Person merken, bis zu welchem Eintrag (src/lib/neuigkeiten.ts) schon gesehen.
-- Im Supabase-Dashboard unter "SQL Editor" einfügen und "Run" klicken (mehrfach ausführbar).
alter table public.user_settings add column if not exists neuigkeiten_gesehen text; -- id des zuletzt gesehenen Eintrags, null = noch keiner
