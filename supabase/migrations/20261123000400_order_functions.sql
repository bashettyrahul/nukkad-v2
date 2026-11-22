-- ============================================================
-- Order placement as ONE transaction.
-- Prices come from the products table, never from the client.
-- Only the server (service role) may call it, after validating input.
-- ============================================================

create or replace function public.place_order(
  p_store_handle text,
  p_items        jsonb,   -- [{ "product_id": uuid, "quantity": int }, ...]
  p_buyer        jsonb,   -- { "name", "phone_e164", "area", "city" }
  p_note         text default null,
  p_channel      public.order_channel default 'whatsapp'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_store       public.stores;
  v_item        record;
  v_product     record;
  v_subtotal    integer := 0;
  v_customer_id uuid;
  v_order       public.orders;
begin
  select * into v_store from public.stores where handle = p_store_handle and is_published;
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
    where id = v_item.product_id and store_id = v_store.id and is_visible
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
    set name = excluded.name,
        area = coalesce(excluded.area, public.customers.area),
        city = coalesce(excluded.city, public.customers.city)
  returning id into v_customer_id;

  insert into public.orders (store_id, customer_id, subtotal_paise, buyer_note, channel)
  values (v_store.id, v_customer_id, v_subtotal, nullif(p_note, ''), p_channel)
  returning * into v_order;

  insert into public.order_items (order_id, product_id, product_name, unit_price_paise, quantity)
  select v_order.id, p.id, p.name, p.price_paise, r.quantity
  from (
    select (e ->> 'product_id')::uuid as product_id, sum((e ->> 'quantity')::int)::int as quantity
    from jsonb_array_elements(p_items) e
    group by 1
  ) r
  join public.products p on p.id = r.product_id;

  return jsonb_build_object(
    'order_id', v_order.id,
    'short_code', v_order.short_code,
    'total_paise', v_order.total_paise,
    'store_whatsapp', v_store.whatsapp_e164,
    'store_name', v_store.name
  );
end;
$$;

revoke all on function public.place_order(text, jsonb, jsonb, text, public.order_channel)
  from public, anon, authenticated;
grant execute on function public.place_order(text, jsonb, jsonb, text, public.order_channel)
  to service_role;

-- ------------------------------------------------------------
-- Seller dashboard numbers. SECURITY INVOKER: RLS decides what the caller can see.
-- GMV counts orders the seller confirmed, was paid for, or fulfilled.
-- ------------------------------------------------------------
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
    'gmv_paise', coalesce(sum(o.total_paise) filter (where o.status in ('confirmed', 'paid', 'fulfilled')), 0),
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

revoke all on function public.store_stats(uuid, timestamptz) from public, anon;
grant execute on function public.store_stats(uuid, timestamptz) to authenticated;
