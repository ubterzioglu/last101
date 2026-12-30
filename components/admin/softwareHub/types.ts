import type { SoftwareHubParticipantCategory } from '@/types/software-hub';

/** Participant tables handled by ParticipantSection (`tavla`, `typing`, `vct` are archived events). */
export type ParticipantCategory = SoftwareHubParticipantCategory;

export interface ParticipantSectionProps {
  category: ParticipantCategory;
  /** Archived event: no mutating actions, read-only notice. */
  archived?: boolean;
}
