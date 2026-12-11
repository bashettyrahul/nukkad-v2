-- DRAFT (Stage 6, not applied): Nukkad's own subscriptions (flow B). See ADR 0009.
-- Prices and limits are rows edited by platform admins; no price lives in code.

create type public.billing_interval as enum ('month', 'year');
create type public.feature_kind as enum ('boolean', 'limit');
create type public.subscription_status as enum ('active', 'trialing', 'pending', 'past_due', 'halted', 'cancelled');

create table public.features (
  key         text primary key check (key ~ '^[a-z][a-z0-9_.]{1,63}$'),
  name        text not null,
  kind        public.feature_kind not null,
  unit        text,                 -- e.g. 'count', 'bytes', 'credits'
  is_metered  boolean not null default false,  -- resets each period (AI credits) vs. a standing cap (products)
  created_at  timestamptz not null default now()
);

create table public.plans (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique check (code ~ '^[a-z][a-z0-9_-]{1,31}$'),
  name        text not null,
  description text,
  is_active   boolean not null default true,
  is_default  boolean not null default false,   -- the free plan every new store starts on
  sort        integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create unique index plans_one_default_idx on public.plans (is_default) where is_default;
create trigger plans_updated_at before update on public.plans
  for each row execute function public.set_updated_at();

create table public.plan_prices (
  id               uuid primary key default gen_random_uuid(),
  plan_id          uuid not null references public.plans (id) on delete cascade,
  billing_interval public.billing_interval not null,
  amount_paise     integer not null check (amount_paise >= 0),
  currency         char(3) not null default 'INR',
  tax_inclusive    boolean not null default true,   -- D8: prices include GST; stored per price so it can change
  gst_rate_bp      integer not null default 1800 check (gst_rate_bp between 0 and 10000),  -- basis points
  provider_plan_id text,          -- e.g. Razorpay plan id; null for free
  is_active        boolean not null default true,
  created_at       timestamptz not null default now()
);
create unique index plan_prices_active_idx on public.plan_prices (plan_id, billing_interval) where is_active;

create table public.plan_features (
  plan_id     uuid not null references public.plans (id) on delete cascade,
  feature_key text not null references public.features (key) on delete cascade,
  limit_value bigint check (limit_value is null or limit_value >= 0),  -- null = unlimited; booleans use 1/0
  primary key (plan_id, feature_key)
);

create table public.add_ons (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique,
  name         text not null,
  feature_key  text not null references public.features (key),
  extra_value  bigint not null check (extra_value > 0),
  amount_paise integer not null check (amount_paise >= 0),
  is_active    boolean not null default true
);

create table public.store_subscriptions (
  store_id             uuid primary key references public.stores (id) on delete cascade,
  plan_id              uuid not null references public.plans (id),
  plan_price_id        uuid references public.plan_prices (id),
  status               public.subscription_status not null default 'active',
  provider             text check (provider in ('razorpay')),
  provider_ref         text,
  current_period_start timestamptz,
  current_period_end   timestamptz,
  grace_until          timestamptz,
  cancel_at_period_end boolean not null default false,
  scheduled_plan_id    uuid references public.plans (id),  -- downgrade at period end
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (provider, provider_ref)
);
create trigger store_subscriptions_updated_at before update on public.store_subscriptions
  for each row execute function public.set_updated_at();

create table public.subscription_events (
  id           bigint generated always as identity primary key,
  provider     text not null,
  event_id     text not null,
  event_type   text not null,
  store_id     uuid references public.stores (id) on delete set null,
  payload      jsonb not null,
  received_at  timestamptz not null default now(),
  processed_at timestamptz,
  error        text,
  unique (provider, event_id)
);

create table public.usage_counters (
  store_id    uuid not null references public.stores (id) on delete cascade,
  feature_key text not null references public.features (key),
  period      date not null,  -- first day of the billing period; '1970-01-01' for standing caps
  used        bigint not null default 0 check (used >= 0),
  primary key (store_id, feature_key, period)
);

-- Every new store starts on the default (free) plan.
create or replace function public.start_default_subscription()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_plan uuid;
begin
  select id into v_plan from public.plans where is_default and is_active;
  if v_plan is not null then
    insert into public.store_subscriptions (store_id, plan_id) values (new.id, v_plan)
    on conflict (store_id) do nothing;
  end if;
  return new;
end $$;
create trigger stores_default_subscription after insert on public.stores
  for each row execute function public.start_default_subscription();

-- Effective limit for a store: plan limit + active add-ons. Null = unlimited, 0 = not allowed.
-- Halted subscriptions fall back to the default plan.
create or replace function public.entitlement_limit(p_store_id uuid, p_feature_key text)
returns bigint language sql stable security definer set search_path = '' as $$
  with effective_plan as (
    select case when s.status in ('halted', 'cancelled') and s.current_period_end < now()
                then (select id from public.plans where is_default)
                else s.plan_id end as plan_id
    from public.store_subscriptions s where s.store_id = p_store_id
  )
  select pf.limit_value
  from effective_plan e
  join public.plan_features pf on pf.plan_id = e.plan_id and pf.feature_key = p_feature_key;
$$;
revoke all on function public.entitlement_limit(uuid, text) from public, anon;
grant execute on function public.entitlement_limit(uuid, text) to authenticated, service_role;

-- ---------- RLS ----------
alter table public.features            enable row level security;
alter table public.plans               enable row level security;
alter table public.plan_prices         enable row level security;
alter table public.plan_features       enable row level security;
alter table public.add_ons             enable row level security;
alter table public.store_subscriptions enable row level security;
alter table public.subscription_events enable row level security;
alter table public.usage_counters      enable row level security;

-- The public pricing page reads active plans.
create policy "features: public read" on public.features for select to anon, authenticated using (true);
create policy "plans: public read active" on public.plans
  for select to anon, authenticated using (is_active or public.is_admin());
create policy "plan_prices: public read active" on public.plan_prices
  for select to anon, authenticated using (is_active or public.is_admin());
create policy "plan_features: public read" on public.plan_features for select to anon, authenticated using (true);
create policy "add_ons: public read active" on public.add_ons
  for select to anon, authenticated using (is_active or public.is_admin());

create policy "store_subscriptions: members read" on public.store_subscriptions
  for select to authenticated using (public.is_store_member(store_id) or public.is_admin());
create policy "usage_counters: members read" on public.usage_counters
  for select to authenticated using (public.is_store_member(store_id) or public.is_admin());
-- subscription_events: no policies => service role only.

-- All billing writes happen on the server (admin actions and verified webhooks).
revoke insert, update, delete on public.features, public.plans, public.plan_prices, public.plan_features,
  public.add_ons, public.store_subscriptions, public.subscription_events, public.usage_counters
  from anon, authenticated;
