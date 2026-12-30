/**
 * Single source of truth for the Etkinlikler (Software Hub) admin sub-sections.
 *
 * Used by `SoftwareHubAdminClient` (validates `?section=`, renders the section list and the
 * archive) and `AdminSidebar` (active sections as sub-links under Etkinlikler). Archived sections
 * belong to past events: they open read-only behind the "Arşiv" toggle and are not in the sidebar.
 */
export interface SoftwareHubSection {
  /** Stable key persisted in the `?section=` query param. */
  key: string;
  /** Short label shown in the sidebar and on the section list. */
  label: string;
  /** One line on the section list. */
  description: string;
  /** Past event: read-only, listed under "Arşiv". */
  archived?: boolean;
}

export const SOFTWARE_HUB_SECTIONS: readonly SoftwareHubSection[] = [
  { key: 'promote', label: 'Tanıtım Başvuruları', description: 'Kendini veya projesini tanıtmak isteyen üyeler' },
  { key: 'cvopt', label: 'CV Optimizasyonu', description: 'CV inceleme başvuruları' },
  { key: 'discussion', label: 'Tartışma', description: 'Geri bildirim ve tartışma mesajları' },
  { key: 'founders', label: 'Founder Başvuruları', description: 'Founder etkinliği başvuruları ve anket linkleri' },
  { key: 'founderSurvey', label: 'Founder Etkinlik Anketi', description: 'Zaman dilimleri ve oylar' },
  { key: 'tournament', label: 'Tavla Turnuvası', description: 'Geçmiş turnuva katılımcıları ve eşleşmeler', archived: true },
  { key: 'hackathon', label: 'Vibecoding Hackathonu', description: 'Geçmiş hackathon katılımcıları', archived: true },
  { key: 'typing', label: 'Klavye Yarışması', description: 'Geçmiş yarışma katılımcıları ve eşleşmeler', archived: true },
  { key: 'meeting', label: 'Toplantı Anketi', description: 'Geçmiş toplantı katılım yanıtları', archived: true },
] as const;

export const ACTIVE_SOFTWARE_HUB_SECTIONS = SOFTWARE_HUB_SECTIONS.filter((section) => !section.archived);
export const ARCHIVED_SOFTWARE_HUB_SECTIONS = SOFTWARE_HUB_SECTIONS.filter((section) => section.archived);

/** Fast membership check for validating an incoming `?section=` value. */
export const SOFTWARE_HUB_SECTION_KEYS: ReadonlySet<string> = new Set(
  SOFTWARE_HUB_SECTIONS.map((section) => section.key),
);
