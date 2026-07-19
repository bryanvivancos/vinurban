-- Step 2/2: user management columns, helpers, RLS.
-- Run AFTER 003_add_superadmin_role.sql has committed.

alter table public.users
  add column if not exists email text,
  add column if not exists is_active boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

update public.users u
set email = a.email
from auth.users a
where u.id = a.id
  and (u.email is null or u.email = '');

create unique index if not exists users_email_unique
  on public.users (email)
  where email is not null;

drop trigger if exists users_set_updated_at on public.users;
create trigger users_set_updated_at
  before update on public.users
  for each row
  execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta_role text;
  resolved_role public.user_role;
begin
  meta_role := new.raw_user_meta_data ->> 'role';
  if meta_role in ('admin', 'vigilante', 'superadmin') then
    resolved_role := meta_role::public.user_role;
  else
    resolved_role := 'vigilante';
  end if;

  insert into public.users (id, name, email, role, is_active)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', new.email, 'Usuario'),
    new.email,
    resolved_role,
    true
  );
  return new;
end;
$$;

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.users where id = auth.uid() and is_active = true;
$$;

create or replace function public.is_superadmin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where id = auth.uid()
      and role = 'superadmin'
      and is_active = true
  );
$$;

create or replace function public.is_admin_or_above()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users
    where id = auth.uid()
      and role in ('admin', 'superadmin')
      and is_active = true
  );
$$;

drop policy if exists "users_select_own_or_admin" on public.users;
drop policy if exists "users_update_own_name" on public.users;
drop policy if exists "users_select_own_or_superadmin" on public.users;
drop policy if exists "users_superadmin_update" on public.users;

create policy "users_select_own_or_superadmin"
  on public.users for select
  to authenticated
  using (
    id = auth.uid()
    or public.is_superadmin()
  );

create policy "users_superadmin_update"
  on public.users for update
  to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

drop policy if exists "families_admin_all" on public.families;
drop policy if exists "families_vigilante_select" on public.families;
drop policy if exists "families_staff_select" on public.families;

create policy "families_admin_all"
  on public.families for all
  to authenticated
  using (public.is_admin_or_above())
  with check (public.is_admin_or_above());

create policy "families_staff_select"
  on public.families for select
  to authenticated
  using (
    public.current_user_role() in ('admin', 'superadmin', 'vigilante')
  );
