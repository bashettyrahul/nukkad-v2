-- DRAFT (Stage 4, not applied): media assets and generated sizes. See ADR 0008.
-- Originals go to a private bucket; a job writes WebP sizes to the public 'catalog' bucket.

create type public.media_status as enum ('pending', 'ready', 'rejected', 'orphaned');

create table public.media_assets (
  id             uuid primary key default gen_random_uuid(),
  store_id       uuid not null references public.stores (id) on delete cascade,
  uploaded_by    uuid references auth.users (id) on delete set null,
  original_path  text not null,             -- in the private 'originals' bucket
  sha256         text check (sha256 ~ '^[0-9a-f]{64}$'),
  mime_type      text,
  bytes          bigint not null default 0 check (bytes >= 0),
  width          integer,
  height         integer,
  status         public.media_status not null default 'pending',
  reject_reason  text,
  created_at     timestamptz not null default now(),
  orphaned_at    timestamptz
);
create unique index media_assets_dedupe_idx on public.media_assets (store_id, sha256) where sha256 is not null;
create index media_assets_store_idx on public.media_assets (store_id, created_at desc);

create table public.media_variants (
  asset_id uuid not null references public.media_assets (id) on delete cascade,
  size     integer not null check (size in (160, 480, 960, 1600)),
  format   text not null default 'webp' check (format in ('webp', 'avif')),
  path     text not null unique,   -- {store_id}/{asset_id}/{size}.{format} in 'catalog'
  bytes    bigint not null check (bytes >= 0),
  primary key (asset_id, size, format)
);

alter table public.media_assets   enable row level security;
alter table public.media_variants enable row level security;

create policy "media_assets: members read" on public.media_assets
  for select to authenticated using (public.is_store_member(store_id) or public.is_admin());
create policy "media_variants: members read" on public.media_variants
  for select to authenticated
  using (exists (select 1 from public.media_assets a
                 where a.id = asset_id and (public.is_store_member(a.store_id) or public.is_admin())));
-- Rows are created by the upload service and the image job (service role) after plan checks.
revoke insert, update, delete on public.media_assets, public.media_variants from anon, authenticated;

-- Storage used per store (originals + variants), compared with the plan's storage limit.
create or replace function public.store_media_bytes(p_store_id uuid)
returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce((select sum(bytes) from public.media_assets where store_id = p_store_id and status <> 'rejected'), 0)
       + coalesce((select sum(v.bytes) from public.media_variants v
                   join public.media_assets a on a.id = v.asset_id
                   where a.store_id = p_store_id), 0);
$$;
revoke all on function public.store_media_bytes(uuid) from public, anon;
grant execute on function public.store_media_bytes(uuid) to authenticated, service_role;

-- Private bucket for originals: no client policies; uploads use signed URLs issued by the server.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('originals', 'originals', false, 15728640, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
