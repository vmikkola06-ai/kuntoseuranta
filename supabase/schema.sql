-- Kuntoseuranta: tietokantaskeema Supabaselle
-- Aja tämä kokonaan Supabase Dashboardissa: SQL Editor -> New query -> Run

-- ---------- TREENI ----------

create table program_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day text not null,              -- 'ma' | 'ti' | 'ke' | 'to' | 'pe' | 'la' | 'su'
  name text not null,
  sets int not null default 3,
  reps int not null default 10,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null,
  day text not null,
  created_at timestamptz not null default now()
);

create table workout_log_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  workout_log_id uuid not null references workout_logs(id) on delete cascade,
  name text not null,
  weight numeric,
  reps int,
  sets int
);

-- ---------- RUOKAVALIO ----------

create table diet_targets (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  kcal int not null default 2200,
  protein int not null default 150,
  carbs int not null default 220,
  fat int not null default 70
);

create table meal_plan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  day text not null,
  slot text not null,             -- 'aamiainen' | 'lounas' | 'paivallinen' | 'valipala'
  text text not null default '',
  unique (user_id, day, slot)
);

create table food_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null,
  name text not null,
  kcal int not null default 0,
  protein int not null default 0,
  carbs int not null default 0,
  fat int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- PAINO ----------

create table weight_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null,
  weight numeric not null,
  note text,
  created_at timestamptz not null default now()
);

-- ---------- ROW LEVEL SECURITY ----------
-- RLS tarkoittaa: tietokanta itse suodattaa rivit niin, että jokainen
-- käyttäjä näkee (ja voi muokata) VAIN omat rivinsä, vaikka koodissa
-- ei erikseen suodatettaisi user_id:n mukaan. Ilman näitä politiikkoja
-- RLS-käytössä oleva taulu ei näytä KENELLEKÄÄN mitään.

alter table program_exercises enable row level security;
alter table workout_logs enable row level security;
alter table workout_log_entries enable row level security;
alter table diet_targets enable row level security;
alter table meal_plan enable row level security;
alter table food_log enable row level security;
alter table weight_log enable row level security;

create policy "Omat rivit" on program_exercises
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Omat rivit" on workout_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Omat rivit" on workout_log_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Omat rivit" on diet_targets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Omat rivit" on meal_plan
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Omat rivit" on food_log
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Omat rivit" on weight_log
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
