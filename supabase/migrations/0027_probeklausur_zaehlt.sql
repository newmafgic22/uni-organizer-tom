-- Feste Probeklausuren zählen wie normale Fragen (Tagesziel und Glücksrad, Serie, XP, Rangliste, Abzeichen):
-- ihre Antworten landen in karten_antworten mit quelle 'probe' und schluessel "probe:<klausur>:<aufgabe>", z. B. "probe:gvwl:3:7".
-- In der Lernkartei tauchen sie nicht auf (dort zählen nur Schlüssel echter Karten).
-- Im Supabase-Dashboard unter "SQL Editor" einfügen und "Run" klicken (mehrfach ausführbar).

do $$
declare c text;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.karten_antworten'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%quelle%'
  loop
    execute format('alter table public.karten_antworten drop constraint %I', c);
  end loop;
end $$;

alter table public.karten_antworten
  add constraint karten_antworten_quelle_check check (quelle in ('begriff', 'ki', 'eigen', 'probe'));
