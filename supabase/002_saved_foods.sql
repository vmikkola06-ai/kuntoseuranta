-- Lisäys skeemaan: tallennetut ruoat pikalisäystä varten.
-- Aja tämä Supabasen SQL Editorissa (aiempi schema.sql on jo ajettu, tämä vain lisää yhden taulun).

create table saved_foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  kcal int not null default 0,
  protein int not null default 0,
  carbs int not null default 0,
  fat int not null default 0,
  created_at timestamptz not null default now()
);

alter table saved_foods enable row level security;

create policy "Omat rivit" on saved_foods
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
