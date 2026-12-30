-- Kırık link bildirimleri artık silinmek yerine "çözüldü" olarak işaretlenir.
-- status: 'open' (varsayılan) | 'resolved'; resolved_at çözülme zamanı.
-- Mevcut satırlar 'open' olur. Herkese açık form (anon insert) bu sütunları göndermez; varsayılanlar
-- devreye girer. Anon rolün okuma yetkisi yoktur (20261021171000), bu migration onu değiştirmez.
-- Yalnızca ekleme yapan, geriye dönük uyumlu bir migration: kod deploy'undan önce uygulanması güvenlidir.

alter table public.broken_link_reports
  add column if not exists status text not null default 'open',
  add column if not exists resolved_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'broken_link_reports_status_check'
      and conrelid = 'public.broken_link_reports'::regclass
  ) then
    alter table public.broken_link_reports
      add constraint broken_link_reports_status_check check (status in ('open', 'resolved'));
  end if;
end $$;

create index if not exists broken_link_reports_status_created_at_idx
  on public.broken_link_reports (status, created_at desc);

-- Anon yalnızca rapor ekleyebilir; durum alanlarını kendisi belirleyemesin. Herkese açık form
-- (app/api/broken-link-reports) yalnızca bu üç sütunu yazar ve insert sonrası select yapmaz.
revoke insert, update on public.broken_link_reports from anon, authenticated;
grant insert (agency_id, agency_name, report_text) on public.broken_link_reports to anon, authenticated;
