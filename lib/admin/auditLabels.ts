/** Turkish labels for audit rows (admin_audit_log) and news editor history (news_editor_actions). */

const ACTION_LABELS: Record<string, string> = {
  login: 'Giriş yaptı',
  logout: 'Çıkış yaptı',
  create: 'Oluşturdu',
  update: 'Güncelledi',
  delete: 'Sildi',
  publish: 'Yayınladı',
  unpublish: 'Yayından kaldırdı',
  reject: 'Reddetti',
  archive: 'Arşivledi',
  feature: 'Öne çıkardı',
  unfeature: 'Öne çıkarmayı kaldırdı',
  approve: 'Onayladı',
  pending: 'Beklemeye aldı',
  resolve: 'Çözüldü işaretledi',
  reopen: 'Yeniden açtı',
  run: 'Çalıştırdı',
  test: 'Test etti',
  upload: 'Dosya yükledi',
  reset: 'Sıfırladı',
  toggle: 'Durumunu değiştirdi',
  activate: 'Etkinleştirdi',
  deactivate: 'Pasifleştirdi',
  set_active: 'Etkinlik durumunu değiştirdi',
  reset_password: 'Şifre yeniledi',
  create_author: 'Yazar ekledi',
  update_author: 'Yazarı güncelledi',
  create_post: 'Yazı ekledi',
  update_post: 'Yazıyı güncelledi',
  delete_post: 'Yazıyı sildi',
  toggle_publish: 'Yayın durumunu değiştirdi',
  assign: 'Atadı',
  remove: 'Kaldırdı',
  clear: 'Temizledi',
  status: 'Durumu değiştirdi',
  comment: 'Not ekledi',
};

const ENTITY_LABELS: Record<string, string> = {
  news_post: 'Haber',
  news_source: 'Haber kaynağı',
  news_settings: 'Haber ayarları',
  news_pipeline: 'Haber pipeline',
  news_upload: 'Haber görseli',
  security_note: 'Güvenlik notu',
  service_finder_job: 'Tarama işi',
  service_finder_candidate: 'Tarama adayı',
  admin_session: 'Admin oturumu',
  corner_upload: 'Blog görseli',
  corner: 'Blog',
  discussion: 'Tartışma mesajı',
  devuser: 'DevUser profili',
  bracket: 'Eşleşme tablosu',
  participant: 'Katılımcı',
  founder_event: 'Founder etkinliği',
  founder_submission: 'Founder başvurusu',
  provider_submission: 'Hizmet önerisi',
  recruitment_agency: 'İşe alım ajansı',
  broken_link_report: 'Kırık link bildirimi',
  meeting_attendance: 'Toplantı anketi',
};

function humanize(value: string): string {
  const text = value.replace(/[_-]+/g, ' ').trim();
  return text ? text.charAt(0).toLocaleUpperCase('tr-TR') + text.slice(1) : '-';
}

export function auditActionLabel(action: string | null | undefined): string {
  const key = String(action || '').trim().toLowerCase();
  return ACTION_LABELS[key] ?? humanize(key);
}

export function auditEntityLabel(entity: string | null | undefined): string {
  const key = String(entity || '').trim().toLowerCase();
  return ENTITY_LABELS[key] ?? humanize(key);
}

const NEWS_HISTORY_LABELS: Record<string, string> = {
  create: 'Oluşturuldu',
  update: 'Güncellendi',
  publish: 'Yayınlandı',
  reject: 'Reddedildi',
  archive: 'Arşivlendi',
  feature: 'Öne çıkarıldı',
  unfeature: 'Öne çıkarma kaldırıldı',
  delete: 'Silindi',
  ai_summary: 'Yapay zeka özeti oluşturuldu',
  ingest: 'Pipeline ile eklendi',
};

/** Label for a news_editor_actions.action_type value. */
export function newsHistoryLabel(actionType: string | null | undefined): string {
  const key = String(actionType || '').trim().toLowerCase();
  return NEWS_HISTORY_LABELS[key] ?? humanize(key);
}
