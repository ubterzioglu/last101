-- DevUser gizlilik düzeltmesi (2026-12-30).
--
-- 1) Profildeki "Göster" kutuları (linkedin_gorunur / whatsapp_gorunur) canlıda migration dışı eklenmişti
--    ama hiçbir yerde uygulanmıyordu. Sütunlar burada kayda geçer (yoksa eklenir).
-- 2) devuser_public view'ı anon'a açık: LinkedIn adresi iletişim izninden bağımsız dönüyordu.
--    Artık LinkedIn için iletisim_izni + linkedin_gorunur, WhatsApp için iletisim_izni + whatsapp_gorunur gerekir.
--    Sütun adları ve tipleri değişmediği için CREATE OR REPLACE mevcut yetkileri korur.
-- 3) Eski statik uygulamadan kalan PIN sütunları (canlıda tamamen boş) kaldırılır (security-batches S10).

alter table public.devuser add column if not exists email_gorunur boolean default true;
alter table public.devuser add column if not exists linkedin_gorunur boolean default true;
alter table public.devuser add column if not exists whatsapp_gorunur boolean default true;

create or replace view public.devuser_public as
select
  id,
  ad_soyad,
  sehir,
  rol,
  deneyim_seviye,
  aktif_kod,
  guclu_alanlar,
  programlama_dilleri,
  framework_platformlar,
  devops_cloud,
  ilgi_konular,
  ogrenmek_istenen,
  is_arama_durumu,
  ai_app_builders,
  freelance_aciklik,
  katilma_amaci,
  isbirligi_turu,
  profesyonel_destek_verebilir,
  profesyonel_destek_almak,
  kullanilan_ide,
  kullanilan_agent,
  case
    when iletisim_izni = true and coalesce(linkedin_gorunur, true) = true
      and linkedin_url is not null and linkedin_url <> '' then linkedin_url
    else null::text
  end as linkedin_url,
  case
    when iletisim_izni = true and coalesce(whatsapp_gorunur, true) = true
      and whatsapp_tel is not null and whatsapp_tel <> '' then whatsapp_tel
    else null::text
  end as whatsapp_tel,
  iletisim_izni,
  created_at
from public.devuser
where aratilabilir = true and approval_status = 'approved';

alter table public.devuser drop column if exists login_pin_hash;
alter table public.devuser drop column if exists login_pin_salt;
