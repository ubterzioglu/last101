/**
 * Soft login gate for questionnaire tools: the first questions are open to
 * everyone, the next question and the result need a free account.
 */
export const FREE_QUESTION_LIMIT = 3;

export type GateAuthStatus = 'loading' | 'authed' | 'anon';

/** `open`: show the flow; `locked`: show the login panel; `checking`: auth still resolving. */
export type GateState = 'open' | 'locked' | 'checking';

export function resolveGateState({
  status,
  answeredCount,
  finished,
  limit = FREE_QUESTION_LIMIT,
}: {
  status: GateAuthStatus;
  answeredCount: number;
  finished: boolean;
  limit?: number;
}): GateState {
  if (status === 'authed') return 'open';
  if (answeredCount < limit && !finished) return 'open';
  return status === 'loading' ? 'checking' : 'locked';
}

/** sessionStorage key per tool; bump the version when the stored shape changes. */
export function toolSessionKey(slug: string): string {
  return `a101-arac-v1:${slug}`;
}
