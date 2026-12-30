-- Haber kuyruğu odağı ve temizliği (2026-12-30).
--
-- Durum: pipeline her gün çalışıyor ve ~25 haberi 'pending_review' olarak ekliyor, ancak Ekim'den beri
-- inceleme yapılmadığı için kuyrukta 5.000+ kayıt birikti; editörün güncel işi bulması imkânsızlaştı.
-- 1) Konu dışı kaynak: TRT Haber Dünya (ortalama relevance_score ~2/100) kapatılır.
-- 2) 30 günden eski bekleyen kayıtlar silinmez, 'archived' yapılır (reviewed_by ile işaretli, geri alınabilir).
-- 3) Kuyruğun yeniden şişmemesi için günlük pg_cron işi aynı kuralı uygular.
--
-- Geri alma: update public.news_posts set status = 'pending_review', reviewed_at = null, reviewed_by = null
--            where reviewed_by in ('system:queue-cleanup', 'system:queue-expire');

update public.news_sources
set is_active = false, updated_at = now()
where name = 'TRT Haber Dünya' and is_active = true;

update public.news_posts
set status = 'archived',
    reviewed_at = now(),
    reviewed_by = 'system:queue-cleanup',
    editor_notes = concat_ws(E'\n', nullif(editor_notes, ''), 'Otomatik arşiv (2026-12-30): 30 günden eski inceleme kuyruğu.'),
    updated_at = now()
where status = 'pending_review'
  and created_at < now() - interval '30 days';

do $$
begin
  if exists (select 1 from cron.job where jobname = 'news-queue-expire') then
    perform cron.unschedule('news-queue-expire');
  end if;
  perform cron.schedule(
    'news-queue-expire',
    '30 6 * * *',
    $job$
      update public.news_posts
      set status = 'archived', reviewed_at = now(), reviewed_by = 'system:queue-expire', updated_at = now()
      where status = 'pending_review' and created_at < now() - interval '30 days';
    $job$
  );
end;
$$;
