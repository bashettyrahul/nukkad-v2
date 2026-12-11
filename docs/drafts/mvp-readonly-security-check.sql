-- Nukkad MVP: read-only security check
-- Every statement below is a SELECT. Nothing is changed.
-- Run in the MVP Supabase project: SQL Editor -> New query -> paste -> Run.
-- Then export each result (or screenshot it) and share it in the thread.

-- 1. Is Row Level Security on for each public table?
select c.relname as table_name,
       c.relrowsecurity as rls_on,
       c.relforcerowsecurity as rls_forced
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relkind = 'r'
 order by 1;

-- 2. Every RLS policy on public tables (who can read/write what).
select tablename, policyname, permissive, roles, cmd,
       qual as using_expression,
       with_check as with_check_expression
  from pg_policies
 where schemaname = 'public'
 order by tablename, cmd, policyname;

-- 3. Storage buckets and whether they are public.
select id, name, public, file_size_limit, allowed_mime_types
  from storage.buckets
 order by id;

-- 4. Storage policies (who may upload, overwrite, delete files).
select policyname, permissive, roles, cmd,
       qual as using_expression,
       with_check as with_check_expression
  from pg_policies
 where schemaname = 'storage'
 order by policyname;

-- 5. Table privileges granted to the public roles (anon = anyone, authenticated = any logged-in user).
select table_name, grantee, string_agg(privilege_type, ', ' order by privilege_type) as privileges
  from information_schema.role_table_grants
 where table_schema = 'public' and grantee in ('anon', 'authenticated')
 group by table_name, grantee
 order by table_name, grantee;

-- 6. Column types of the main tables (to plan the V2 migration).
select table_name, column_name, data_type, is_nullable, column_default
  from information_schema.columns
 where table_schema = 'public'
   and table_name in ('stores', 'products', 'orders', 'seller_profiles', 'admin_actions')
 order by table_name, ordinal_position;

-- 7. Functions in public, and whether they run with elevated rights (security definer).
select p.proname as function_name,
       p.prosecdef as security_definer,
       pg_get_function_identity_arguments(p.oid) as arguments
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
 order by 1;

-- 8. Row counts (sizes only, no personal data).
select 'stores' as table_name, count(*) from public.stores
union all select 'products', count(*) from public.products
union all select 'orders', count(*) from public.orders
union all select 'seller_profiles', count(*) from public.seller_profiles;
