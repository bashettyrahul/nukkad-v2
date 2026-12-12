-- ============================================================
-- Stage 3: store memberships, soft delete, SEO fields, handle redirects,
-- audit log, platform settings, outbox.
-- From docs/drafts/stage3-migrations/01_members_soft_delete_audit.sql, with:
--   * anonymous reads limited by column grants instead of a view (finding V7),
--   * server functions for soft delete and member role changes.
-- ============================================================

-- ---------- new columns first (functions below reference them) ----------
alter table public.stores
  add column deleted_at      timestamptz,
  add column published_at    timestamptz,
  add column seo_title       text check (char_length(seo_title) <= 70),
  add column seo_description text check (char_length(seo_description) <= 160),
  add column is_indexable    boolean not null default false;

alter table public.products add column deleted_at timestamptz;
alter table public.customers
  add column whatsapp_opt_in_at  timestamptz,
  add column marketing_opt_in_at timestamptz,
  add column deleted_at          timestamptz;

-- ---------- store memberships ----------
create type public.store_role as enum ('staff', 'manager', 'owner');

create table public.store_members (
  store_id   uuid not null references public.stores (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       public.store_role not null,
  invited_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  primary key (store_id, user_id)
);
create index store_members_user_idx on public.store_members (user_id);

insert into public.store_members (store_id, user_id, role)
select id, owner_id, 'owner' from public.stores
on conflict do nothing;

create or replace function public.add_store_owner_member()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.store_members (store_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (store_id, user_id) do update set role = 'owner';
  return new;
end $$;
create trigger stores_owner_member after insert on public.stores
  for each row execute function public.add_store_owner_member();

-- Role order: staff < manager < owner. Deleted stores have no members.
create or replace function public.is_store_member(p_store_id uuid, p_min_role public.store_role default 'staff')
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.store_members m
    join public.stores s on s.id = m.store_id
    where m.store_id = p_store_id
      and m.user_id = (select auth.uid())
      and m.role >= p_min_role
      and s.deleted_at is null
  );
$$;
revoke all on function public.is_store_member(uuid, public.store_role) from public;
grant execute on function public.is_store_member(uuid, public.store_role) to anon, authenticated;

-- Existing policies (products, customers, orders, storage) call owns_store();
-- it now means "any member of a live store".
create or replace function public.owns_store(p_store_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_store_member(p_store_id, 'staff');
$$;

alter table public.store_members enable row level security;
create policy "store_members: members read their store" on public.store_members
  for select to authenticated using (public.is_store_member(store_id) or public.is_admin());
-- Role changes and removals go through the functions below, never direct writes.
-- Invites (by email) need the auth admin API and come with the members UI in Stage 4.
revoke insert, update, delete on public.store_members from anon, authenticated;

-- ---------- stores: soft delete, managers edit, no hard delete ----------
drop policy "stores: public read published" on public.stores;
create policy "stores: public read published" on public.stores
  for select to anon, authenticated using (is_published and deleted_at is null);

drop policy "stores: owner read" on public.stores;
create policy "stores: members read" on public.stores
  for select to authenticated using (public.is_store_member(id) or public.is_admin());

drop policy "stores: owner update" on public.stores;
create policy "stores: managers update" on public.stores
  for update to authenticated
  using (public.is_store_member(id, 'manager') or public.is_admin())
  with check (public.is_store_member(id, 'manager') or public.is_admin());

drop policy "stores: owner delete" on public.stores;
revoke delete on public.stores from anon, authenticated;
-- deleted_at, is_indexable and published_at are set by server functions, never by clients.
grant update (seo_title, seo_description) on public.stores to authenticated;

-- Finding V7: anonymous visitors must not see owner_id. They get every column except it.
-- (Policies that join stores, such as the public products policy, only need id, is_published, deleted_at.)
revoke select on public.stores from anon;
grant select (id, handle, name, tagline, story, category, city, whatsapp_e164, logo_path, theme,
  is_published, is_accepting_orders, seo_title, seo_description, is_indexable, published_at,
  deleted_at, created_at, updated_at) on public.stores to anon;

-- Owner soft-deletes a store. Its handle is freed by renaming it, so the seller can reuse it later.
create or replace function public.soft_delete_store(p_store_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_store public.stores;
begin
  if not public.is_store_member(p_store_id, 'owner') then
    raise exception 'store_not_found';
  end if;
  select * into v_store from public.stores where id = p_store_id for update;
  update public.stores
     set deleted_at = now(),
         is_published = false,
         is_accepting_orders = false,
         handle = 'deleted-' || substr(replace(id::text, '-', ''), 1, 20)
   where id = p_store_id;
  insert into public.audit_logs (actor_id, store_id, action, target_type, target_id, detail)
  values ((select auth.uid()), p_store_id, 'store.soft_delete', 'store', p_store_id::text,
          jsonb_build_object('handle', v_store.handle));
end $$;

-- ---------- products: hide soft-deleted ones from the public ----------
drop policy "products: public read visible" on public.products;
create policy "products: public read visible" on public.products
  for select to anon, authenticated
  using (
    is_visible and deleted_at is null and exists (
      select 1 from public.stores s
      where s.id = store_id and s.is_published and s.deleted_at is null
    )
  );
revoke delete on public.products from authenticated;  -- soft delete via update of deleted_at
grant update (deleted_at) on public.products to authenticated;

-- ---------- old handles keep working (301) ----------
create table public.handle_redirects (
  old_handle text primary key check (old_handle ~ '^[a-z0-9_-]{1,64}$'),
  store_id   uuid not null references public.stores (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.handle_redirects enable row level security;
create policy "handle_redirects: public read" on public.handle_redirects
  for select to anon, authenticated using (true);
revoke insert, update, delete on public.handle_redirects from anon, authenticated;

create or replace function public.record_handle_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.handle is distinct from old.handle then
    -- A soft-deleted store's freed handle is not redirected.
    if new.deleted_at is null then
      insert into public.handle_redirects (old_handle, store_id) values (old.handle, old.id)
      on conflict (old_handle) do update set store_id = excluded.store_id;
    end if;
    delete from public.handle_redirects where old_handle = new.handle;
  end if;
  return new;
end $$;
create trigger stores_handle_redirect after update of handle on public.stores
  for each row execute function public.record_handle_change();

-- ---------- audit log (insert-only; written by server functions and audit()) ----------
create table public.audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  store_id    uuid references public.stores (id) on delete set null,
  action      text not null check (char_length(action) <= 80),
  target_type text not null,
  target_id   text,
  detail      jsonb not null default '{}',
  created_at  timestamptz not null default now()
);
create index audit_logs_store_idx on public.audit_logs (store_id, created_at desc);
alter table public.audit_logs enable row level security;
create policy "audit_logs: admins and store owners read" on public.audit_logs
  for select to authenticated
  using (public.is_admin() or (store_id is not null and public.is_store_member(store_id, 'owner')));
revoke insert, update, delete on public.audit_logs from anon, authenticated;

-- For server code using the service role (no auth.uid()), pass the acting user in p_actor_id.
create or replace function public.audit(
  p_action text, p_target_type text, p_target_id text,
  p_store_id uuid default null, p_detail jsonb default '{}', p_actor_id uuid default null
) returns void language sql security definer set search_path = '' as $$
  insert into public.audit_logs (actor_id, store_id, action, target_type, target_id, detail)
  values (coalesce(p_actor_id, (select auth.uid())), p_store_id, p_action, p_target_type, p_target_id, p_detail);
$$;
revoke all on function public.audit(text, text, text, uuid, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.audit(text, text, text, uuid, jsonb, uuid) to service_role;

-- soft_delete_store writes audit_logs, so it is created above but granted here.
revoke all on function public.soft_delete_store(uuid) from public, anon;
grant execute on function public.soft_delete_store(uuid) to authenticated;

-- ---------- member management (owner only; a store always keeps one owner) ----------
create or replace function public.set_store_member_role(p_store_id uuid, p_user_id uuid, p_role public.store_role)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_old public.store_role;
begin
  if not public.is_store_member(p_store_id, 'owner') then
    raise exception 'forbidden';
  end if;
  -- Lock the store's member rows so two owners cannot demote each other at once.
  perform 1 from public.store_members where store_id = p_store_id for update;
  select role into v_old from public.store_members where store_id = p_store_id and user_id = p_user_id;
  if not found then
    raise exception 'member_not_found';
  end if;
  if v_old = 'owner' and p_role <> 'owner'
     and (select count(*) from public.store_members where store_id = p_store_id and role = 'owner') = 1 then
    raise exception 'last_owner';
  end if;
  update public.store_members set role = p_role where store_id = p_store_id and user_id = p_user_id;
  insert into public.audit_logs (actor_id, store_id, action, target_type, target_id, detail)
  values ((select auth.uid()), p_store_id, 'member.role_change', 'user', p_user_id::text,
          jsonb_build_object('from', v_old, 'to', p_role));
end $$;
revoke all on function public.set_store_member_role(uuid, uuid, public.store_role) from public, anon;
grant execute on function public.set_store_member_role(uuid, uuid, public.store_role) to authenticated;

create or replace function public.remove_store_member(p_store_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_old public.store_role;
begin
  -- Owners remove anyone; any member may leave on their own.
  if not (public.is_store_member(p_store_id, 'owner')
          or (p_user_id = (select auth.uid()) and public.is_store_member(p_store_id))) then
    raise exception 'forbidden';
  end if;
  perform 1 from public.store_members where store_id = p_store_id for update;
  select role into v_old from public.store_members where store_id = p_store_id and user_id = p_user_id;
  if not found then
    raise exception 'member_not_found';
  end if;
  if v_old = 'owner'
     and (select count(*) from public.store_members where store_id = p_store_id and role = 'owner') = 1 then
    raise exception 'last_owner';
  end if;
  delete from public.store_members where store_id = p_store_id and user_id = p_user_id;
  insert into public.audit_logs (actor_id, store_id, action, target_type, target_id, detail)
  values ((select auth.uid()), p_store_id, 'member.remove', 'user', p_user_id::text,
          jsonb_build_object('role', v_old));
end $$;
revoke all on function public.remove_store_member(uuid, uuid) from public, anon;
grant execute on function public.remove_store_member(uuid, uuid) to authenticated;

-- ---------- platform settings (admin-editable config, e.g. grace days, alert thresholds) ----------
create table public.platform_settings (
  key        text primary key,
  value      jsonb not null,
  updated_by uuid references auth.users (id),
  updated_at timestamptz not null default now()
);
alter table public.platform_settings enable row level security;
create policy "platform_settings: admins read" on public.platform_settings
  for select to authenticated using (public.is_admin());
revoke insert, update, delete on public.platform_settings from anon, authenticated;

-- ---------- outbox for background jobs ----------
create table public.domain_events (
  id           bigint generated always as identity primary key,
  kind         text not null,
  store_id     uuid references public.stores (id) on delete cascade,
  payload      jsonb not null default '{}',
  created_at   timestamptz not null default now(),
  processed_at timestamptz,
  attempts     integer not null default 0,
  last_error   text
);
create index domain_events_pending_idx on public.domain_events (created_at) where processed_at is null;
alter table public.domain_events enable row level security;  -- no policies: service role only
revoke all on public.domain_events from anon, authenticated;
