-- Admin ve köşe yazarı girişleri için kalıcı hız sınırı (rate limit) sayaçları.
-- Anahtar biçimi: '<kapsam>:ip:<tuzlu IP özeti>' veya '<kapsam>:global'. Ham IP saklanmaz.
-- Uygulama bu tabloya ulaşamazsa süreç içi bellekteki sayaçlara düşer (lib/admin/rateLimit.ts).
--
-- Güvenlik: RLS açık, policy yok, anon/authenticated için yetki yok; yalnızca service_role.
-- Yalnızca ekleme yapan bir migration: kod deploy'undan önce uygulanması güvenlidir.

create table if not exists public.admin_auth_attempts (
  key text primary key,
  attempts integer not null default 0,
  window_started_at timestamptz not null default timezone('utc'::text, now()),
  blocked_until timestamptz,
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists admin_auth_attempts_updated_at_idx
  on public.admin_auth_attempts (updated_at);

alter table public.admin_auth_attempts enable row level security;

revoke all on table public.admin_auth_attempts from anon, authenticated;
grant select, insert, update, delete on table public.admin_auth_attempts to service_role;

comment on table public.admin_auth_attempts is
  'Giriş denemesi sayaçları (IP başına ve genel). Yalnızca service_role erişir.';
