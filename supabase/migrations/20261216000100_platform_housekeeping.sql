-- ============================================================
-- Housekeeping for the service-role platform tables (rate_limits, idempotency_keys).
--
-- rate_limit_hit() only deletes a key's old windows when that same key is hit again, and
-- claimIdempotencyKey() only deletes an expired key when that key is reused. Keys that never
-- come back (one-off IPs, one-off API calls) stayed forever, so both tables grew with traffic.
-- ============================================================

-- Counters are short-lived and cheap to lose: skip the WAL on every checkout hit.
-- After a crash Postgres empties an unlogged table, which only resets the current windows.
alter table public.rate_limits set unlogged;

create index rate_limits_window_idx on public.rate_limits (window_start);

-- Deletes rows no request can still use. The longest rate-limit window is 10 minutes, so a day
-- leaves a wide margin; idempotency keys are honoured for 24 hours (see modules/platform/service.ts).
create or replace function public.purge_expired_platform_rows()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rate_limits integer;
  v_idempotency integer;
begin
  delete from public.rate_limits where window_start < now() - interval '1 day';
  get diagnostics v_rate_limits = row_count;
  delete from public.idempotency_keys where created_at < now() - interval '24 hours';
  get diagnostics v_idempotency = row_count;
  return jsonb_build_object('rate_limits', v_rate_limits, 'idempotency_keys', v_idempotency);
end $$;
revoke all on function public.purge_expired_platform_rows() from public, anon, authenticated;
grant execute on function public.purge_expired_platform_rows() to service_role;

-- Run it every 15 minutes where pg_cron exists (Supabase local and cloud). Skipped where it does
-- not (the embedded Postgres used by the tests), so the migration still applies there.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    execute $sql$
      select cron.schedule('purge-expired-platform-rows', '*/15 * * * *',
                           'select public.purge_expired_platform_rows()')
    $sql$;
  end if;
end $$;
