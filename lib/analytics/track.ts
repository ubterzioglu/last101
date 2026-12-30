import { readConsent } from '@/lib/analytics/consent';
import { isPrivateAnalyticsPath } from '@/lib/analytics/private-paths';

/** Product events measured on public pages. */
export type TrackEvent = 'tool_start' | 'tool_gate_view' | 'tool_complete' | 'signup_click';

export type TrackProps = Record<string, string | number | boolean | undefined>;

export const GA_MEASUREMENT_ID = 'G-GNYJ39RG89';

interface GoatCounter {
  count: (vars: { path: string; title?: string; event?: boolean }) => void;
}

type AnalyticsWindow = Window & {
  goatcounter?: GoatCounter;
  gtag?: (...args: unknown[]) => void;
};

function definedProps(props: TrackProps): Record<string, string | number | boolean> {
  return Object.fromEntries(
    Object.entries(props).filter((entry): entry is [string, string | number | boolean] => entry[1] !== undefined),
  );
}

/** GoatCounter event path, e.g. "tool_gate_view/vize-secim". */
export function goatCounterEventPath(event: TrackEvent, props: TrackProps = {}): string {
  const tool = typeof props.tool === 'string' ? props.tool : '';
  return tool ? `${event}/${tool}` : event;
}

/**
 * Sends a product event. GoatCounter (cookieless) counts it as an event;
 * Google Analytics gets it only after analytics consent. Does nothing on the
 * server, on private paths or before the scripts are loaded.
 */
export function track(event: TrackEvent, props: TrackProps = {}): void {
  if (typeof window === 'undefined') return;
  if (isPrivateAnalyticsPath(window.location.pathname)) return;

  const analyticsWindow = window as AnalyticsWindow;
  try {
    analyticsWindow.goatcounter?.count({ path: goatCounterEventPath(event, props), title: event, event: true });
    if (readConsent()?.analytics === true) {
      analyticsWindow.gtag?.('event', event, definedProps(props));
    }
  } catch {
    // Analytics must never break the page.
  }
}

/** Page view for client-side navigations (GoatCounter is loaded with no_onload). */
export function trackPageView(pathname: string): void {
  if (typeof window === 'undefined' || isPrivateAnalyticsPath(pathname)) return;
  try {
    (window as AnalyticsWindow).goatcounter?.count({ path: pathname });
  } catch {
    // Analytics must never break the page.
  }
}
