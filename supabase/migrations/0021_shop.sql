-- Münzen-Shop: Käufe (Skins, Themes, Titel, Sticker, Serien-Schutz, Duell-Joker, Boss-Items) und Wetten im Quizduell.
-- Kontostand = 100 Start + 1 Münze je 10 XP + Wettgewinne − Wettverluste − Käufe (rechnet die App).
create table if not exists public.shop_kaeufe (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  artikel text not null,
  preis int not null check (preis >= 0),
  ziel text,                       -- z. B. Fach-ID (Boss-Item), Tag (Serien-Schutz), "duell:idx" (Joker)
  verbraucht_at timestamptz,       -- Verbrauchsartikel: wann eingesetzt
  created_at timestamptz not null default now()
);
create index if not exists shop_kaeufe_user_idx on public.shop_kaeufe (user_id);
alter table public.shop_kaeufe enable row level security;
drop policy if exists "Gruppe liest Käufe" on public.shop_kaeufe;
create policy "Gruppe liest Käufe" on public.shop_kaeufe for select using (user_id in (select public.gruppe_ids()));
drop policy if exists "eigene Käufe" on public.shop_kaeufe;
create policy "eigene Käufe" on public.shop_kaeufe for insert with check (user_id = auth.uid());
drop policy if exists "eigene Käufe ändern" on public.shop_kaeufe;
create policy "eigene Käufe ändern" on public.shop_kaeufe for update using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.shop_kaeufe to authenticated;
grant all on public.shop_kaeufe to service_role;

-- Wetten im Quizduell: Münzen-Einsatz (beide setzen gleich viel) und optional ein echter Einsatz als Text (z. B. "ein Kaffee")
alter table public.duelle add column if not exists einsatz int not null default 0 check (einsatz between 0 and 10000);
alter table public.duelle add column if not exists wette text check (wette is null or length(wette) <= 80);

-- Duell-Joker: welcher Joker bei welcher Frage
alter table public.duell_antworten add column if not exists joker text;
