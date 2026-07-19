-- Step 1/2: add superadmin to enum (run alone, then 004).
-- PostgreSQL cannot use a newly added enum value in the same transaction.

alter type public.user_role add value if not exists 'superadmin';
