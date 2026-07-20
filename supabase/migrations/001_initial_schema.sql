-- VinUrban Centenario — MVP schema
-- Run this in the Supabase SQL editor (or via supabase db push).
-- Fresh installs: run 001 then 003 is optional if this file is already up to date.
-- Prefer: 001 (base) → 003 (superadmin). This file keeps the original base schema.

-- Roles
create type public.user_role as enum ('admin', 'vigilante');

-- Profiles linked to auth.users
create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  role public.user_role not null default 'vigilante',
  created_at timestamptz not null default now()
);

-- Families (address derived from street/block/lot/stage — never stored)
-- Address parts may be empty; uniqueness only when all four are filled (see also 006).
create table public.families (
  id uuid primary key default gen_random_uuid(),
  owner_name text not null,
  phone text,
  street text not null default '',
  block text not null default '',
  lot text not null default '',
  stage text not null default '',
  notes text,
  qr_code text not null unique,
  paid_until_date date not null default '1970-01-01',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index families_unique_address
  on public.families (street, block, lot, stage)
  where street <> '' and block <> '' and lot <> '' and stage <> '';

create index families_owner_name_idx on public.families (owner_name);
create index families_paid_until_date_idx on public.families (paid_until_date);
create index families_qr_code_idx on public.families (qr_code);

-- Keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger families_set_updated_at
  before update on public.families
  for each row
  execute function public.set_updated_at();

-- Auto-create profile on signup (role set via service role / SQL after)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', new.email, 'Usuario'),
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'vigilante')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Helper: current user's role
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.users where id = auth.uid();
$$;

-- RLS
alter table public.users enable row level security;
alter table public.families enable row level security;

-- users policies
create policy "users_select_own_or_admin"
  on public.users for select
  to authenticated
  using (
    id = auth.uid()
    or public.current_user_role() = 'admin'
  );

create policy "users_update_own_name"
  on public.users for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- families: admin full access
create policy "families_admin_all"
  on public.families for all
  to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- families: vigilante read-only
create policy "families_vigilante_select"
  on public.families for select
  to authenticated
  using (public.current_user_role() in ('admin', 'vigilante'));
