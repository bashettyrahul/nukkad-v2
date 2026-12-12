-- DRAFT: proposed plans as DATA. Prices are proposals (Roy's brief); admins edit them in the admin panel.
-- Limits are placeholders for product discussion, not decisions. Prices are GST-inclusive (D8).

insert into public.features (key, name, kind, unit, is_metered) values
  ('products.max',        'Products',                 'limit',   'count',   false),
  ('storage.bytes',       'Image storage',            'limit',   'bytes',   false),
  ('members.max',         'Team members',             'limit',   'count',   false),
  ('ai.credits',          'AI listing credits',       'limit',   'credits', true),
  ('analytics.advanced',  'Advanced analytics',       'boolean', null,      false),
  ('seo.advanced',        'Advanced SEO settings',    'boolean', null,      false),
  ('branding.remove',     'Remove Nukkad branding',   'boolean', null,      false),
  ('custom_domain',       'Custom domain',            'boolean', null,      false)
on conflict (key) do nothing;

insert into public.plans (code, name, is_default, sort) values
  ('free', 'Free', true, 0), ('starter', 'Starter', false, 1),
  ('growth', 'Growth', false, 2), ('business', 'Business', false, 3)
on conflict (code) do nothing;

insert into public.plan_prices (plan_id, billing_interval, amount_paise)
select id, 'month', case code when 'free' then 0 when 'starter' then 19900 when 'growth' then 49900 else 99900 end
from public.plans
on conflict do nothing;

-- Placeholder limits (null = unlimited; booleans 1 = on, 0 = off).
insert into public.plan_features (plan_id, feature_key, limit_value)
select p.id, f.key, v.limit_value
from public.plans p
cross join lateral (values
  ('products.max',       case p.code when 'free' then 25 when 'starter' then 100 when 'growth' then 500 else null end),
  ('storage.bytes',      case p.code when 'free' then 104857600 when 'starter' then 524288000
                                     when 'growth' then 2147483648 else 10737418240 end),
  ('members.max',        case p.code when 'free' then 1 when 'starter' then 2 when 'growth' then 5 else 15 end),
  ('ai.credits',         case p.code when 'free' then 10 when 'starter' then 50 when 'growth' then 200 else 1000 end),
  ('analytics.advanced', case p.code when 'free' then 0 when 'starter' then 0 else 1 end),
  ('seo.advanced',       case p.code when 'free' then 0 else 1 end),
  ('branding.remove',    case p.code when 'business' then 1 else 0 end),
  ('custom_domain',      case p.code when 'business' then 1 else 0 end)
) as v(feature_key, limit_value)
join public.features f on f.key = v.feature_key
on conflict do nothing;
