-- Schnellere Abfragen der Antworten (Startseite, Lernen, Kalender, Duell).
-- Nur Indexe, keine Daten- oder Rechte-Änderung. Kann beliebig oft ausgeführt werden.
create index if not exists antworten_user_zeit_idx on public.antworten (user_id, created_at);
create index if not exists antworten_letzte_idx on public.antworten (user_id, thema_id, art, nr, created_at desc);
