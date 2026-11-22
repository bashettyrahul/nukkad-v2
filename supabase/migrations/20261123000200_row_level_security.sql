-- ============================================================
-- Row-level security.
-- Principle: the browser may READ public catalogue data and its OWN data.
-- All order/customer/payment WRITES go through the server (service role)
-- after validation, so prices and totals can never be set by a client.
-- RLS is the second line of defence, not the only one.
-- ============================================================

-- ---------- helpers ----------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.owns_store(p_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.stores
    where id = p_store_id and owner_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.owns_store(uuid) from public;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.owns_store(uuid) to anon, authenticated;

alter table public.profiles       enable row level security;
alter table public.user_roles     enable row level security;
alter table public.stores         enable row level security;
alter table public.products       enable row level security;
alter table public.customers      enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;
alter table public.payments       enable row level security;
alter table public.payment_events enable row level security;

-- ---------- profiles ----------
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or public.is_admin());
create policy "profiles: update own" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---------- user_roles: readable by the user, writable only by service role ----------
create policy "user_roles: read own" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

-- ---------- stores ----------
create policy "stores: public read published" on public.stores
  for select to anon, authenticated using (is_published);
create policy "stores: owner read" on public.stores
  for select to authenticated using (owner_id = (select auth.uid()) or public.is_admin());
create policy "stores: owner insert" on public.stores
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "stores: owner update" on public.stores
  for update to authenticated
  using (owner_id = (select auth.uid()) or public.is_admin())
  with check (owner_id = (select auth.uid()) or public.is_admin());
create policy "stores: owner delete" on public.stores
  for delete to authenticated using (owner_id = (select auth.uid()));

-- ---------- products ----------
create policy "products: public read visible" on public.products
  for select to anon, authenticated
  using (
    is_visible and exists (
      select 1 from public.stores s where s.id = store_id and s.is_published
    )
  );
create policy "products: owner read" on public.products
  for select to authenticated using (public.owns_store(store_id) or public.is_admin());
create policy "products: owner insert" on public.products
  for insert to authenticated with check (public.owns_store(store_id));
create policy "products: owner update" on public.products
  for update to authenticated
  using (public.owns_store(store_id) or public.is_admin())
  with check (public.owns_store(store_id) or public.is_admin());
create policy "products: owner delete" on public.products
  for delete to authenticated using (public.owns_store(store_id));

-- ---------- customers / orders / items / payments: owner + admin read only ----------
create policy "customers: owner read" on public.customers
  for select to authenticated using (public.owns_store(store_id) or public.is_admin());

create policy "orders: owner read" on public.orders
  for select to authenticated using (public.owns_store(store_id) or public.is_admin());
create policy "orders: owner update status" on public.orders
  for update to authenticated
  using (public.owns_store(store_id))
  with check (public.owns_store(store_id));

create policy "order_items: owner read" on public.order_items
  for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id and (public.owns_store(o.store_id) or public.is_admin())
  ));

create policy "payments: owner read" on public.payments
  for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id and (public.owns_store(o.store_id) or public.is_admin())
  ));

-- payment_events: no policies => only the service role can touch it.

-- ---------- column privileges: a seller may change ONLY the order status ----------
revoke insert, update, delete on public.orders, public.order_items, public.customers,
  public.payments, public.payment_events, public.user_roles from anon, authenticated;
grant update (status) on public.orders to authenticated;

-- Sellers must not be able to move their store to another owner or rename its id.
-- (A column-level REVOKE does not override a table-level GRANT, so we allowlist.)
revoke update on public.stores from anon, authenticated;
grant update (handle, name, tagline, story, category, city, whatsapp_e164, logo_path,
  theme, is_published, is_accepting_orders) on public.stores to authenticated;
revoke insert, update, delete on public.products from anon;
