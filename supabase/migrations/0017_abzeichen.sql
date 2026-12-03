-- Abzeichen "Nachteule" / "Frühaufsteher": Antworten je Person und Stunde (Berliner Zeit)
create or replace function public.gruppe_stunden()
returns table (user_id uuid, stunde int, anzahl int)
language sql stable security definer
set search_path = ''
as $$
  select a.user_id, extract(hour from a.created_at at time zone 'Europe/Berlin')::int, count(*)::int
  from public.antworten a
  where a.user_id in (select public.gruppe_ids())
  group by 1, 2
$$;
revoke all on function public.gruppe_stunden() from public, anon;
grant execute on function public.gruppe_stunden() to authenticated;
