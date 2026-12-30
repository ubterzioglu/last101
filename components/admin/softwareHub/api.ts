import type { SoftwareHubBracketSlot, SoftwareHubParticipant } from '@/types/software-hub';

// Endpoints and small helpers shared by the Etkinlikler (Software Hub) admin sections.

export const PARTICIPANT_LIST_API_URL = '/api/participant-admin-list';
export const PARTICIPANT_ACTION_API_URL = '/api/participant-admin-action';
export const DISCUSSION_LIST_API_URL = '/api/devuser-dis-admin-list';
export const DISCUSSION_ACTION_API_URL = '/api/devuser-dis-admin-action';
export const MEETING_ADMIN_LIST_API_URL = '/api/meeting-attendance-admin-list';
export const MEETING_RESET_API_URL = '/api/meeting-attendance-reset';
/** Typed confirmation the meeting reset route requires (`?confirm=SIFIRLA`). */
export const MEETING_RESET_CONFIRMATION = 'SIFIRLA';

export { formatDateTime as formatDate } from '@/lib/admin/format';

const DATE_MAP: Record<string, string> = {
  '2026-03-20': '20 Mart Cuma', '2026-03-21': '21 Mart Cumartesi', '2026-03-22': '22 Mart Pazar',
  '2026-03-27': '27 Mart Cuma', '2026-03-28': '28 Mart Cumartesi', '2026-03-29': '29 Mart Pazar',
  '2026-04-03': '3 Nisan Cuma', '2026-04-04': '4 Nisan Cumartesi', '2026-04-05': '5 Nisan Pazar',
  '2026-04-10': '10 Nisan Cuma', '2026-04-11': '11 Nisan Cumartesi', '2026-04-12': '12 Nisan Pazar',
  '2026-04-17': '17 Nisan Cuma', '2026-04-18': '18 Nisan Cumartesi', '2026-04-19': '19 Nisan Pazar',
  '2026-04-24': '24 Nisan Cuma', '2026-04-25': '25 Nisan Cumartesi', '2026-04-26': '26 Nisan Pazar',
};

/** Meeting poll date option (`2026-03-20`) as a Turkish label. */
export function formatDateLabel(dateValue: string): string {
  return DATE_MAP[dateValue] || dateValue;
}

const BRACKET_ROUND_NAMES = [
  ...Array<string>(16).fill('Son 16'),
  ...Array<string>(8).fill('Çeyrek final'),
  ...Array<string>(4).fill('Yarı final'),
  ...Array<string>(2).fill('Final'),
];

export function bracketRoundName(index: number): string {
  return BRACKET_ROUND_NAMES[index] ?? '-';
}

export function getParticipantNameById(participants: SoftwareHubParticipant[], participantId: string | null): string {
  if (!participantId) return '';
  return participants.find((p) => p.id === participantId)?.name || '';
}

/** Filled bracket slots with their position (empty placeholder slots are skipped). */
export function filledBracketSlots(bracket: SoftwareHubBracketSlot[]): Array<{ index: number; slot: SoftwareHubBracketSlot }> {
  return bracket.map((slot, index) => ({ index, slot })).filter(({ slot }) => Boolean(slot.participant_id));
}

export function normalizeLinkedinUrl(value: string): string {
  const raw = value.trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) {
    try {
      const parsed = new URL(raw);
      const host = parsed.hostname.toLowerCase();
      if (host === 'linkedin.com' || host === 'www.linkedin.com' || host.endsWith('.linkedin.com')) {
        return parsed.toString();
      }
    } catch {
      return '';
    }
    return '';
  }
  if (/^(www\.)?linkedin\.com\//i.test(raw)) return `https://${raw}`;
  return '';
}

export function buildWaMeUrl(value: string | null | undefined): string {
  const digits = String(value || '').replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}` : '';
}

export function normalizeDiscussionStatus(status: string | undefined): 'approved' | 'pending' {
  return String(status || '').toLowerCase() === 'approved' ? 'approved' : 'pending';
}

export type ApprovalFilter = 'all' | 'pending' | 'approved';

export const APPROVAL_TABS: ReadonlyArray<{ key: ApprovalFilter; label: string }> = [
  { key: 'all', label: 'Tümü' },
  { key: 'pending', label: 'Onay bekleyen' },
  { key: 'approved', label: 'Onaylı' },
];

export function isApprovalFilter(value: string): value is ApprovalFilter {
  return value === 'all' || value === 'pending' || value === 'approved';
}
