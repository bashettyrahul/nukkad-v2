-- ============================================================
-- Nukkad v2 — core schema
-- Money is stored as integer paise (₹1 = 100 paise). Never float, never text.
-- Phone numbers are stored in E.164 (+919876543210).
-- Every table has RLS enabled in the next migration; nothing is public by default.
-- ============================================================

-- gen_random_uuid() is built into Postgres 13+, no extension needed.

-- ---------- enums ----------
create type public.app_role as enum ('admin', 'support');
create type public.order_status as enum ('pending', 'confirmed', 'paid', 'fulfilled', 'cancelled');
create type public.order_channel as enum ('whatsapp', 'web');
create type public.payment_status as enum ('created', 'paid', 'failed', 'refunded');

-- ---------- shared trigger: updated_at ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- profiles (1:1 with auth.users) ----------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text check (char_length(full_name) <= 120),
  phone_e164  text check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  avatar_path text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- roles (platform staff only; sellers need no role) ----------
create table public.user_roles (
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       public.app_role not null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- ---------- stores ----------
create table public.stores (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references auth.users (id) on delete cascade,
  handle              text not null unique
                        check (handle ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'),
  name                text not null check (char_length(name) between 2 and 80),
  tagline             text check (char_length(tagline) <= 160),
  story               text check (char_length(story) <= 4000),
  category            text not null,
  city                text not null check (char_length(city) <= 80),
  whatsapp_e164       text not null check (whatsapp_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  logo_path           text,
  theme               smallint not null default 0 check (theme between 0 and 15),
  is_published        boolean not null default true,
  is_accepting_orders boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index stores_owner_id_idx on public.stores (owner_id);
create index stores_city_category_idx on public.stores (city, category) where is_published;
create trigger stores_updated_at before update on public.stores
  for each row execute function public.set_updated_at();

-- ---------- products ----------
create table public.products (
  id               uuid primary key default gen_random_uuid(),
  store_id         uuid not null references public.stores (id) on delete cascade,
  slug             text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,78}[a-z0-9]$|^[a-z0-9]$'),
  name             text not null check (char_length(name) between 1 and 120),
  description      text check (char_length(description) <= 4000),
  price_paise      integer not null check (price_paise >= 0),
  compare_at_paise integer check (compare_at_paise is null or compare_at_paise >= 0),
  currency         char(3) not null default 'INR',
  image_paths      text[] not null default '{}' check (cardinality(image_paths) <= 8),
  is_visible       boolean not null default true,
  stock            integer check (stock is null or stock >= 0),  -- null = not tracked
  position         integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (store_id, slug)
);
create index products_store_visible_idx on public.products (store_id, position) where is_visible;
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- ---------- customers (per store: a buyer of store A is not a buyer of store B) ----------
create table public.customers (
  id         uuid primary key default gen_random_uuid(),
  store_id   uuid not null references public.stores (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 120),
  phone_e164 text not null check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  area       text check (char_length(area) <= 160),
  city       text check (char_length(city) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, phone_e164)
);
create trigger customers_updated_at before update on public.customers
  for each row execute function public.set_updated_at();

-- ---------- orders ----------
create table public.orders (
  id             uuid primary key default gen_random_uuid(),
  short_code     text not null unique
                   default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  store_id       uuid not null references public.stores (id) on delete restrict,
  customer_id    uuid not null references public.customers (id) on delete restrict,
  status         public.order_status not null default 'pending',
  channel        public.order_channel not null default 'whatsapp',
  subtotal_paise integer not null check (subtotal_paise >= 0),
  delivery_paise integer not null default 0 check (delivery_paise >= 0),
  total_paise    integer generated always as (subtotal_paise + delivery_paise) stored,
  currency       char(3) not null default 'INR',
  buyer_note     text check (char_length(buyer_note) <= 1000),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index orders_store_created_idx on public.orders (store_id, created_at desc);
create index orders_customer_idx on public.orders (customer_id);
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

-- ---------- order line items (prices snapshotted at order time) ----------
create table public.order_items (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders (id) on delete cascade,
  product_id       uuid references public.products (id) on delete set null,
  product_name     text not null,
  unit_price_paise integer not null check (unit_price_paise >= 0),
  quantity         integer not null check (quantity between 1 and 999),
  line_total_paise integer generated always as (unit_price_paise * quantity) stored
);
create index order_items_order_idx on public.order_items (order_id);

-- ---------- payments ----------
create table public.payments (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete restrict,
  provider     text not null check (provider in ('razorpay', 'cashfree', 'manual')),
  provider_ref text not null,  -- e.g. Razorpay payment link id
  amount_paise integer not null check (amount_paise > 0),
  status       public.payment_status not null default 'created',
  payment_url  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (provider, provider_ref)
);
create index payments_order_idx on public.payments (order_id);
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

-- Raw webhook events: the unique key makes webhook handling idempotent.
create table public.payment_events (
  id          bigint generated always as identity primary key,
  provider    text not null,
  event_id    text not null,
  event_type  text not null,
  payload     jsonb not null,
  received_at timestamptz not null default now(),
  unique (provider, event_id)
);
