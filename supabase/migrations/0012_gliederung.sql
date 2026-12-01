-- Fach-Zusammenfassung: pro Fach höchstens 5 Kapitel mit Überblick, darunter die Themen.
-- Der Lernlauf schreibt die Gliederung (Claude-Abo), die App zeigt sie. Mitglieder lesen sie über "geteilt lesen" auf courses mit.
-- Im Supabase-Dashboard unter "SQL Editor" einfügen und "Run" klicken (mehrfach ausführbar).
alter table public.courses add column if not exists gliederung jsonb;      -- {einleitung, kapitel: [{titel, kurz, ueberblick, themen: [uuid]}]}
alter table public.courses add column if not exists gliederung_at timestamptz; -- letzter Versuch des Lernlaufs
