-- ============================================================
-- Stage 3: store payment settings, order state machine, status history,
-- payment method/status, safer webhook processing, rate limits, idempotency keys.
-- From docs/drafts/stage3-migrations/02_orders_payments.sql, plus fixes for
-- findings V1, V2, V3, V4, V5 and V10 (docs/SECURITY.md).
-- Flow A only (store sales). Nukkad subscriptions are Stage 6. See ADR 0004.
-- ============================================================

create type public.payment_method as enum ('upi_direct', 'cod', 'manual', 'gateway');
create type public.order_payment_status as enum ('unpaid', 'pending', 'paid', 'refunded');

-- ---------- store settings (1:1). No row = cash on delivery only. ----------
create table public.store_settings (
  store_id      uuid primary key references public.stores (id) on delete cascade,
  upi_vpa       text check (char_length(upi_vpa) <= 100 and upi_vpa ~ '^[a-zA-Z0-9._-]{2,64}@[a-zA-Z][a-zA-Z0-9.-]{1,64}$'),
  accepts_cod   boolean not null default true,
  accepts_upi   boolean not null default false,
  updated_at    timestamptz not null default now(),
  check (not accepts_upi or upi_vpa is not null),
  check (accepts_upi or accepts_cod)
);
create trigger store_settings_updated_at before update on public.store_settings
  for each row execute function public.set_updated_at();
alter table public.store_settings enable row level security;
create policy "store_settings: public read" on public.store_settings
  for select to anon, authenticated using (true);  -- UPI ID is shown at checkout by design
create policy "store_settings: managers insert" on public.store_settings
  for insert to authenticated with check (public.is_store_member(store_id, 'manager'));
create policy "store_settings: managers update" on public.store_settings
  for update to authenticated
  using (public.is_store_member(store_id, 'manager'))
  with check (public.is_store_member(store_id, 'manager'));
revoke insert, update, delete on public.store_settings from anon;
revoke delete on public.store_settings from authenticated;

-- ---------- orders: payment fields; status changes only through functions ----------
-- Existing orders were settled over WhatsApp, so they become 'manual'; ones with a
-- paid Razorpay link become 'gateway' + 'paid'.
alter table public.orders
  add column payment_method public.payment_method not null default 'manual',
  add column payment_status public.order_payment_status not null default 'unpaid';

update public.orders o
   set payment_method = 'gateway', payment_status = 'paid'
 where exists (select 1 from public.payments p where p.order_id = o.id and p.status = 'paid');

-- 'paid' in order_status is legacy (first commit). Payment now lives in payment_status.
update public.orders set status = 'confirmed', payment_status = 'paid' where status = 'paid';

alter table public.orders alter column payment_method set default 'cod';

-- Finding V5: sellers lose direct UPDATE on orders.status (granted in 20261123000200).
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
  if v_order.status = 'cancelled' then
    raise exception 'invalid_transition';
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

-- ---------- place_order v2 ----------
-- Changes: deleted stores/products are refused; payment method is chosen and checked against
-- store_settings (V1: no Nukkad gateway for store sales); an existing customer's name, area and
-- city are only filled when empty, so a stranger who knows a phone number cannot rename them (V10).
drop function public.place_order(text, jsonb, jsonb, text, public.order_channel);

create or replace function public.place_order(
  p_store_handle   text,
  p_items          jsonb,   -- [{ "product_id": uuid, "quantity": int }, ...]
  p_buyer          jsonb,   -- { "name", "phone_e164", "area", "city" }
  p_note           text default null,
  p_channel        public.order_channel default 'whatsapp',
  p_payment_method public.payment_method default null  -- null = UPI if the store takes it, else COD
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_store       public.stores;
  v_settings    public.store_settings;
  v_method      public.payment_method;
  v_item        record;
  v_product     record;
  v_subtotal    integer := 0;
  v_customer_id uuid;
  v_order       public.orders;
begin
  select * into v_store from public.stores
   where handle = p_store_handle and is_published and deleted_at is null;
  if not found then
    raise exception 'store_not_found';
  end if;
  if not v_store.is_accepting_orders then
    raise exception 'store_paused';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array'
     or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'invalid_items';
  end if;

  select * into v_settings from public.store_settings where store_id = v_store.id;
  if not found then
    v_settings.accepts_cod := true;
    v_settings.accepts_upi := false;
  end if;
  v_method := coalesce(p_payment_method,
    case when v_settings.accepts_upi then 'upi_direct'::public.payment_method else 'cod'::public.payment_method end);
  if not ((v_method = 'upi_direct' and v_settings.accepts_upi)
          or (v_method = 'cod' and v_settings.accepts_cod)) then
    raise exception 'payment_method_unavailable';
  end if;

  -- Validate every line, lock the product rows, and decrement tracked stock.
  for v_item in
    select (e ->> 'product_id')::uuid as product_id, sum((e ->> 'quantity')::int)::int as quantity
    from jsonb_array_elements(p_items) e
    group by 1
  loop
    if v_item.quantity is null or v_item.quantity not between 1 and 999 then
      raise exception 'invalid_quantity';
    end if;

    select id, price_paise, stock into v_product
    from public.products
    where id = v_item.product_id and store_id = v_store.id and is_visible and deleted_at is null
    for update;
    if not found then
      raise exception 'product_unavailable';
    end if;

    if v_product.stock is not null then
      if v_product.stock < v_item.quantity then
        raise exception 'out_of_stock';
      end if;
      update public.products set stock = stock - v_item.quantity where id = v_product.id;
    end if;

    v_subtotal := v_subtotal + v_product.price_paise * v_item.quantity;
  end loop;

  insert into public.customers (store_id, name, phone_e164, area, city)
  values (
    v_store.id,
    p_buyer ->> 'name',
    p_buyer ->> 'phone_e164',
    nullif(p_buyer ->> 'area', ''),
    nullif(p_buyer ->> 'city', '')
  )
  on conflict (store_id, phone_e164) do update
    set area = coalesce(public.customers.area, excluded.area),
        city = coalesce(public.customers.city, excluded.city)
  returning id into v_customer_id;

  insert into public.orders (store_id, customer_id, subtotal_paise, buyer_note, channel, payment_method)
  values (v_store.id, v_customer_id, v_subtotal, nullif(p_note, ''), p_channel, v_method)
  returning * into v_order;

  insert into public.order_items (order_id, product_id, product_name, unit_price_paise, quantity)
  select v_order.id, p.id, p.name, p.price_paise, r.quantity
  from (
    select (e ->> 'product_id')::uuid as product_id, sum((e ->> 'quantity')::int)::int as quantity
    from jsonb_array_elements(p_items) e
    group by 1
  ) r
  join public.products p on p.id = r.product_id;

  insert into public.order_status_history (order_id, from_status, to_status)
  values (v_order.id, null, 'pending');

  return jsonb_build_object(
    'order_id', v_order.id,
    'short_code', v_order.short_code,
    'total_paise', v_order.total_paise,
    'store_whatsapp', v_store.whatsapp_e164,
    'store_name', v_store.name,
    'payment_method', v_method,
    'upi_vpa', case when v_method = 'upi_direct' then v_settings.upi_vpa end
  );
end;
$$;

revoke all on function public.place_order(text, jsonb, jsonb, text, public.order_channel, public.payment_method)
  from public, anon, authenticated;
grant execute on function public.place_order(text, jsonb, jsonb, text, public.order_channel, public.payment_method)
  to service_role;

-- ---------- webhook events: a failed attempt is retried, not skipped (V2) ----------
alter table public.payment_events
  add column processed_at timestamptz,
  add column error        text;

-- Applies a verified gateway event to our records in one transaction (V3: amount must match).
-- Service role only. Returns the order id, or null when the event is for a link we do not know.
create or replace function public.apply_gateway_payment(
  p_provider     text,
  p_provider_ref text,
  p_kind         text,     -- 'paid' | 'failed'
  p_amount_paise integer   -- amount the provider says was paid; required for 'paid'
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_payment public.payments;
begin
  if p_kind not in ('paid', 'failed') then
    raise exception 'invalid_kind';
  end if;
  select * into v_payment from public.payments
   where provider = p_provider and provider_ref = p_provider_ref
   for update;
  if not found then
    return null;
  end if;

  if p_kind = 'failed' then
    update public.payments set status = 'failed' where id = v_payment.id and status = 'created';
    return v_payment.order_id;
  end if;

  if p_amount_paise is distinct from v_payment.amount_paise then
    raise exception 'amount_mismatch';
  end if;
  update public.payments set status = 'paid' where id = v_payment.id;
  update public.orders
     set payment_status = 'paid', payment_method = 'gateway'
   where id = v_payment.order_id and payment_status <> 'paid';
  if found then
    insert into public.audit_logs (actor_id, store_id, action, target_type, target_id, detail)
    select null, o.store_id, 'order.gateway_paid', 'order', o.id::text,
           jsonb_build_object('provider', p_provider, 'provider_ref', p_provider_ref, 'amount_paise', p_amount_paise)
      from public.orders o where o.id = v_payment.order_id;
  end if;
  return v_payment.order_id;
end $$;
revoke all on function public.apply_gateway_payment(text, text, text, integer) from public, anon, authenticated;
grant execute on function public.apply_gateway_payment(text, text, text, integer) to service_role;

-- ---------- rate limits (V4): fixed-window counters in Postgres ----------
-- Keys are hashed by the server (no raw IPs or phone numbers stored).
create table public.rate_limits (
  key          text not null check (char_length(key) <= 200),
  window_start timestamptz not null,
  hits         integer not null default 0,
  primary key (key, window_start)
);
alter table public.rate_limits enable row level security;  -- no policies: service role only
revoke all on public.rate_limits from anon, authenticated;

-- Counts one hit and returns true while the caller is within p_max hits per p_window_seconds.
create or replace function public.rate_limit_hit(p_key text, p_max integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits   integer;
begin
  insert into public.rate_limits as r (key, window_start, hits) values (p_key, v_window, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning hits into v_hits;
  -- Old windows for this key are no longer needed.
  delete from public.rate_limits where key = p_key and window_start < v_window;
  return v_hits <= p_max;
end $$;
revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;

-- ---------- idempotency keys for /api/v1 writes (kept 24 hours) ----------
create table public.idempotency_keys (
  scope        text not null,
  key          text not null check (char_length(key) between 8 and 200),
  request_hash text not null,
  response     jsonb,          -- null while the first request is still running
  created_at   timestamptz not null default now(),
  primary key (scope, key)
);
create index idempotency_keys_created_idx on public.idempotency_keys (created_at);
alter table public.idempotency_keys enable row level security;  -- no policies: service role only
revoke all on public.idempotency_keys from anon, authenticated;

-- ---------- dashboard stats: GMV now counts paid orders by payment_status ----------
create or replace function public.store_stats(p_store_id uuid, p_since timestamptz default now() - interval '30 days')
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'orders', count(*),
    'pending', count(*) filter (where o.status = 'pending'),
    'gmv_paise', coalesce(sum(o.total_paise) filter (
      where o.status <> 'cancelled' and (o.status in ('confirmed', 'fulfilled') or o.payment_status = 'paid')
    ), 0),
    'customers', count(distinct o.customer_id),
    'top_product', (
      select oi.product_name
      from public.order_items oi
      join public.orders o2 on o2.id = oi.order_id
      where o2.store_id = p_store_id and o2.created_at >= p_since and o2.status <> 'cancelled'
      group by oi.product_name
      order by sum(oi.quantity) desc
      limit 1
    )
  )
  from public.orders o
  where o.store_id = p_store_id and o.created_at >= p_since;
$$;
