-- Phase 8: roles for admin accounts (admin or manager).
-- Run this once in the Supabase SQL editor (Dashboard > SQL Editor > New query > paste > Run).
-- It is safe to run more than once. Existing admin accounts become "admin", so nobody loses any access.
-- Customers (clients) are not in this table: they sign in on /login and live in the customers table.

alter table public.admin_users
  add column if not exists role text not null default 'admin';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'admin_users_role_check' and conrelid = 'public.admin_users'::regclass
  ) then
    alter table public.admin_users
      add constraint admin_users_role_check check (role in ('admin', 'manager'));
  end if;
end $$;

-- Make the new column visible to the API straight away.
notify pgrst, 'reload schema';
