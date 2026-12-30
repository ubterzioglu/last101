-- Herkese açık yazma uçları için veritabanı destekli hız sınırı (security-batches S7.2).
-- Uygulama (lib/security/rate-limit.ts) service role ile public.rate_limit_hit'i çağırır.
-- Anahtar "<kapsam>:<anahtarlı IP özeti>" biçimindedir; ham IP saklanmaz.

create table if not exists public.rate_limit_buckets (
  key text primary key,
  window_started_at timestamptz not null default now(),
  hits integer not null default 0
);

alter table public.rate_limit_buckets enable row level security;
revoke all on public.rate_limit_buckets from anon, authenticated;

create index if not exists rate_limit_buckets_window_idx on public.rate_limit_buckets (window_started_at);

create or replace function public.rate_limit_hit(p_key text, p_window_seconds integer, p_max integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hits integer;
  v_window interval := make_interval(secs => greatest(p_window_seconds, 1));
begin
  insert into public.rate_limit_buckets as b (key, window_started_at, hits)
  values (left(p_key, 200), now(), 1)
  on conflict (key) do update
    set hits = case when b.window_started_at < now() - v_window then 1 else b.hits + 1 end,
        window_started_at = case when b.window_started_at < now() - v_window then now() else b.window_started_at end
  returning hits into v_hits;
  return v_hits <= p_max;
end;
$$;

revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'rate-limit-cleanup') then
    perform cron.unschedule('rate-limit-cleanup');
  end if;
  perform cron.schedule(
    'rate-limit-cleanup',
    '15 * * * *',
    $job$ delete from public.rate_limit_buckets where window_started_at < now() - interval '1 day'; $job$
  );
end;
$$;
