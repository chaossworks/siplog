-- Siplog schema. Run this entire file in Supabase SQL Editor.
-- Auth is enabled; only signed-in users can access their own data.

create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null default 'Other',
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists public.variants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brand_id uuid not null references public.brands(id) on delete cascade,
  name text not null,
  default_volume_ml numeric(10,2),
  default_caffeine_mg numeric(10,2),
  created_at timestamptz not null default now(),
  unique (brand_id, name)
);

create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brand_id uuid references public.brands(id) on delete set null,
  variant_id uuid references public.variants(id) on delete set null,
  item_name text not null,
  category text not null default 'Other',
  volume_ml numeric(10,2) not null default 0 check (volume_ml >= 0),
  caffeine_mg numeric(10,2) not null default 0 check (caffeine_mg >= 0),
  -- consumed_at is optional and only used for historical backfills.
  -- entered_at is automatic and powers "logged 12 seconds ago".
  consumed_at timestamptz,
  entered_at timestamptz not null default now(),
  is_historical boolean not null default false,
  notes text
);

create index if not exists entries_user_entered_idx
  on public.entries(user_id, entered_at desc);
create index if not exists entries_user_brand_idx
  on public.entries(user_id, brand_id);

alter table public.brands enable row level security;
alter table public.variants enable row level security;
alter table public.entries enable row level security;

drop policy if exists "Users manage own brands" on public.brands;
create policy "Users manage own brands" on public.brands
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own variants" on public.variants;
create policy "Users manage own variants" on public.variants
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own entries" on public.entries;
create policy "Users manage own entries" on public.entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
