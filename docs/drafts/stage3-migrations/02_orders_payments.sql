-- DRAFT (Stage 3/4, not applied): store payment settings, order state machine,
-- status history, payment method/status, safer webhook processing.
-- Flow A only (store sales). Nukkad subscriptions live in 03_billing.sql. See ADR 0004.

create type public.payment_method as enum ('upi_direct', 'cod', 'manual', 'gateway');
create type public.order_payment_status as enum ('unpaid', 'pending', 'paid', 'refunded');

-- ---------- store settings (1:1) ----------
create table public.store_settings (
  store_id      uuid primary key references public.stores (id) on delete cascade,
  upi_vpa       text check (upi_vpa ~ '^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,64}$'),
  accepts_cod   boolean not null default true,
  accepts_upi   boolean not null default false,
  updated_at    timestamptz not null default now(),
  check (not accepts_upi or upi_vpa is not null)
);
create trigger store_settings_updated_at before update on public.store_settings
  for each row execute function public.set_updated_at();
alter table public.store_settings enable row level security;
create policy "store_settings: public read" on public.store_settings
  for select to anon, authenticated using (true);  -- UPI ID is shown at checkout by design
create policy "store_settings: managers write" on public.store_settings
  for insert to authenticated with check (public.is_store_member(store_id, 'manager'));
create policy "store_settings: managers update" on public.store_settings
  for update to authenticated
  using (public.is_store_member(store_id, 'manager'))
  with check (public.is_store_member(store_id, 'manager'));

-- ---------- orders: payment fields; status changes only through functions ----------
alter table public.orders
  add column payment_method public.payment_method not null default 'upi_direct',
  add column payment_status public.order_payment_status not null default 'unpaid';

-- Sellers lose direct UPDATE on orders.status (granted in 20261123000200); use set_order_status().
revoke update (status) on public.orders from authenticated;
drop policy "orders: owner update status" on public.orders;

create table public.order_status_history (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status   public.order_status not null,
  actor_id    uuid,
  note        text check (char_length(note) <= 500),
  created_at  timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);
alter table public.order_status_history enable row level security;
create policy "order_status_history: members read" on public.order_status_history
  for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_id and (public.is_store_member(o.store_id) or public.is_admin())
  ));
revoke insert, update, delete on public.order_status_history from anon, authenticated;

-- Allowed transitions: pending -> confirmed|cancelled; confirmed -> fulfilled|cancelled.
-- 'paid' in order_status is legacy (v2 first commit) and is no longer a valid target.
create or replace function public.set_order_status(p_order_id uuid, p_to public.order_status, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found or not public.is_store_member(v_order.store_id) then
    raise exception 'order_not_found';
  end if;
  if not (
       (v_order.status = 'pending'   and p_to in ('confirmed', 'cancelled'))
    or (v_order.status = 'confirmed' and p_to in ('fulfilled', 'cancelled'))
  ) then
    raise exception 'invalid_transition';
  end if;

  -- Cancelling returns tracked stock.
  if p_to = 'cancelled' then
    update public.products p
       set stock = p.stock + i.quantity
      from public.order_items i
     where i.order_id = v_order.id and p.id = i.product_id and p.stock is not null;
  end if;

  update public.orders set status = p_to where id = v_order.id;
  insert into public.order_status_history (order_id, from_status, to_status, actor_id, note)
  values (v_order.id, v_order.status, p_to, (select auth.uid()), p_note);
end $$;
revoke all on function public.set_order_status(uuid, public.order_status, text) from public, anon;
grant execute on function public.set_order_status(uuid, public.order_status, text) to authenticated;

-- A store member confirms money received for UPI direct, COD or manual payments. Never for gateway payments.
create or replace function public.mark_order_paid(p_order_id uuid, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found or not public.is_store_member(v_order.store_id) then
    raise exception 'order_not_found';
  end if;
  if v_order.payment_method = 'gateway' then
    raise exception 'gateway_payments_are_confirmed_by_webhook';
  end if;
  if v_order.payment_status = 'paid' then
    return;
  end if;
  update public.orders set payment_status = 'paid' where id = v_order.id;
  insert into public.audit_logs (actor_id, store_id, action, target_type, target_id, detail)
  values ((select auth.uid()), v_order.store_id, 'order.mark_paid', 'order', v_order.id::text,
          jsonb_build_object('method', v_order.payment_method, 'note', p_note));
end $$;
revoke all on function public.mark_order_paid(uuid, text) from public, anon;
grant execute on function public.mark_order_paid(uuid, text) to authenticated;

-- ---------- webhook events: record processing so a failed attempt is retried, not skipped ----------
alter table public.payment_events
  add column processed_at timestamptz,
  add column error        text;
