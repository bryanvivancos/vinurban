-- Login by username (no real email required for admin/vigilante)

alter table public.users
  add column if not exists username text;

-- Backfill from email local-part when possible
update public.users
set username = lower(split_part(email, '@', 1))
where username is null
  and email is not null
  and email <> '';

create unique index if not exists users_username_unique
  on public.users (username)
  where username is not null;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta_role text;
  resolved_role public.user_role;
  meta_username text;
begin
  meta_role := new.raw_user_meta_data ->> 'role';
  if meta_role in ('admin', 'vigilante', 'superadmin') then
    resolved_role := meta_role::public.user_role;
  else
    resolved_role := 'vigilante';
  end if;

  meta_username := nullif(lower(trim(new.raw_user_meta_data ->> 'username')), '');

  insert into public.users (id, name, email, username, role, is_active)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', new.email, 'Usuario'),
    new.email,
    meta_username,
    resolved_role,
    true
  );
  return new;
end;
$$;
