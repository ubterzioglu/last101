-- DEPLOY SONRASI UYGULANIR (fix/security-hardening canlıya çıktıktan sonra).
--
-- /api/broken-link-reports artık service role ile yazıyor ve hız sınırı uyguluyor; anon'un tabloya
-- doğrudan (PostgREST üzerinden, hız sınırsız) insert edebildiği politika kaldırılır.
-- recruitment_agencies ve broken_link_reports için anon/authenticated'ın gereksiz yazma yetkileri
-- (TRUNCATE dahil) geri alınır; herkese açık okuma (recruitment_agencies SELECT) korunur.
-- Önce uygulanırsa eski kod çalışırken kırık link formu bozulur.

drop policy if exists "Anyone can insert broken link reports" on public.broken_link_reports;

revoke insert, update, delete, truncate, references, trigger on public.broken_link_reports from anon, authenticated;
revoke select on public.broken_link_reports from anon, authenticated;

revoke insert, update, delete, truncate, references, trigger on public.recruitment_agencies from anon, authenticated;
