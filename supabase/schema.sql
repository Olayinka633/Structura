-- ============================================================================
-- STRUCTURA — Production Supabase PostgreSQL Schema & Hardened RLS Policies
-- Applied directly to Supabase project: structura (eotmytwgpkgqdsbzxoav)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. User Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  role text not null default 'Civil Engineer / Quantity Surveyor',
  company text default '',
  phone text default '',
  location text default 'Lagos, Nigeria',
  preferred_currency text not null default 'NGN',
  measurement_unit text not null default 'metric',
  theme text not null default 'light',
  notifications jsonb not null default '{"projectUpdates":true,"savedEstimates":true,"priceChanges":true,"reportGeneration":true,"accountActivity":true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Users can insert own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "Users can update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- 2. Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  client_name text default '',
  location text not null default '',
  project_type text not null default 'Residential Building',
  status text not null default 'Planning' check (status in ('Planning', 'In Progress', 'On Hold', 'Completed')),
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  budget numeric(18, 2) not null default 0 check (budget >= 0),
  estimated_cost numeric(18, 2) not null default 0 check (estimated_cost >= 0),
  start_date date,
  target_end_date date,
  description text default '',
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_user_id on public.projects (user_id);
alter table public.projects enable row level security;
drop policy if exists "Users manage own projects" on public.projects;
create policy "Users select own projects" on public.projects
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users insert own projects" on public.projects
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own projects" on public.projects
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own projects" on public.projects
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 3. Project Expenses
create table if not exists public.project_expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  category text not null default 'Materials',
  amount numeric(18, 2) not null check (amount >= 0),
  expense_date date not null default current_date,
  notes text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_expenses_user_id on public.project_expenses (user_id);
create index if not exists idx_expenses_project_id on public.project_expenses (project_id);
alter table public.project_expenses enable row level security;
drop policy if exists "Users manage own expenses" on public.project_expenses;
create policy "Users select own expenses" on public.project_expenses
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users insert own expenses" on public.project_expenses
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own expenses" on public.project_expenses
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own expenses" on public.project_expenses
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 4. Cost Estimates
create table if not exists public.estimates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  project_name text not null,
  location text default '',
  project_type text default 'Residential Building',
  description text default '',
  dimensions text default '',
  items jsonb not null default '[]'::jsonb,
  allowances jsonb not null default '{"wastagePct":5,"labourPct":18,"transportPct":4,"contingencyPct":10,"otherExpenses":0}'::jsonb,
  subtotal numeric(18, 2) not null default 0,
  grand_total numeric(18, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_estimates_user_id on public.estimates (user_id);
create index if not exists idx_estimates_project_id on public.estimates (project_id);
alter table public.estimates enable row level security;
drop policy if exists "Users manage own estimates" on public.estimates;
create policy "Users select own estimates" on public.estimates
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users insert own estimates" on public.estimates
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own estimates" on public.estimates
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own estimates" on public.estimates
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 5. Calculation History
create table if not exists public.calculations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  calculator_type text not null,
  title text not null,
  inputs jsonb not null default '{}'::jsonb,
  results jsonb not null default '{}'::jsonb,
  formula text default '',
  assumptions text default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_calculations_user_id on public.calculations (user_id);
alter table public.calculations enable row level security;
drop policy if exists "Users manage own calculations" on public.calculations;
create policy "Users select own calculations" on public.calculations
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users insert own calculations" on public.calculations
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own calculations" on public.calculations
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own calculations" on public.calculations
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 6. Material Prices (User entries + sample/verified references)
create table if not exists public.material_prices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  name text not null,
  category text not null,
  unit text not null,
  price numeric(18, 2) not null check (price >= 0),
  supplier text default 'Manual Entry',
  location text not null default 'Lagos',
  is_sample boolean not null default false,
  is_verified boolean not null default false,
  history jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_material_prices_user_id on public.material_prices (user_id);
create index if not exists idx_material_prices_category on public.material_prices (category);
alter table public.material_prices enable row level security;
drop policy if exists "Users read sample or own prices" on public.material_prices;
drop policy if exists "Users manage own prices" on public.material_prices;
drop policy if exists "Public read sample or verified prices" on public.material_prices;
drop policy if exists "Users read own prices" on public.material_prices;
create policy "Anon read sample or verified prices" on public.material_prices
  for select to anon using (is_sample = true or is_verified = true);
create policy "Authenticated read accessible prices" on public.material_prices
  for select to authenticated using (is_sample = true or is_verified = true or (select auth.uid()) = user_id);
create policy "Users insert own prices" on public.material_prices
  for insert to authenticated with check ((select auth.uid()) = user_id and is_sample = false and is_verified = false);
create policy "Users update own prices" on public.material_prices
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id and is_sample = false and is_verified = false);
create policy "Users delete own prices" on public.material_prices
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 7. Notifications & Activity Log
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null default 'system',
  title text not null,
  detail text default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_activities_user_id on public.activities (user_id);
alter table public.activities enable row level security;
drop policy if exists "Users manage own activities" on public.activities;
create policy "Users select own activities" on public.activities
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users insert own activities" on public.activities
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own activities" on public.activities
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own activities" on public.activities
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 8. Feedback Submissions
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  name text not null,
  email text not null,
  subject text not null,
  category text not null default 'General',
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_feedback_user_id on public.feedback (user_id);
alter table public.feedback enable row level security;
drop policy if exists "Authenticated users can submit feedback" on public.feedback;
drop policy if exists "Users view own feedback" on public.feedback;
create policy "Users submit feedback" on public.feedback
  for insert to anon, authenticated
  with check (user_id is null or (select auth.uid()) = user_id);
create policy "Users view own feedback" on public.feedback
  for select to authenticated using ((select auth.uid()) = user_id);
