'use client';

import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Button } from '@/components/ui/Button';
import { useAuthUser } from '@/hooks/useAuthUser';
import { track } from '@/lib/analytics/track';
import { resolveGateState, toolSessionKey, type GateState } from '@/lib/tools/gate';
import { buildLoginHref, buildRegisterHref } from '@/lib/utils/safe-next';
import { cn } from '@/lib/utils/cn';

/**
 * State kept in this tab's sessionStorage, so answers survive the trip to
 * /giris and back. Restored after hydration (the server renders `initial`);
 * values that fail `isValid` are ignored. Nothing is sent to the server.
 * Pass a module-level `isValid` so the restore effect runs once.
 */
export function useSessionState<T>(
  slug: string,
  initial: () => T,
  isValid: (value: unknown) => value is T,
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(initial);
  const restored = useRef(false);
  const key = toolSessionKey(slug);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(key);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (isValid(parsed)) setValue(parsed);
      }
    } catch {
      // Storage unavailable or corrupt: start fresh.
    }
    restored.current = true;
  }, [key, isValid]);

  useEffect(() => {
    if (!restored.current) return;
    try {
      window.sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or blocked: the flow still works for this page view.
    }
  }, [key, value]);

  return [value, setValue];
}

/**
 * Gate state plus the product events: tool_start on the first answer,
 * tool_gate_view when the panel shows, tool_complete when a signed-in
 * visitor reaches the result.
 */
export function useToolGate({
  tool,
  answeredCount,
  finished,
}: {
  tool: string;
  answeredCount: number;
  finished: boolean;
}): GateState {
  const { status } = useAuthUser();
  const gate = resolveGateState({ status, answeredCount, finished });
  const sent = useRef({ start: false, gate: false, complete: false });

  useEffect(() => {
    if (answeredCount > 0 && !sent.current.start) {
      sent.current.start = true;
      track('tool_start', { tool });
    }
  }, [answeredCount, tool]);

  useEffect(() => {
    if (gate === 'locked' && !sent.current.gate) {
      sent.current.gate = true;
      track('tool_gate_view', { tool, answered: answeredCount });
    }
  }, [gate, tool, answeredCount]);

  useEffect(() => {
    if (finished && gate === 'open' && !sent.current.complete) {
      sent.current.complete = true;
      track('tool_complete', { tool });
    }
  }, [finished, gate, tool]);

  return gate;
}

/**
 * Moves focus to the new step's heading after a user action (answer, back,
 * reset), never on first render. Attach `focusRef` to the heading.
 */
export function useStepFocus(stepKey: string): {
  focusRef: (node: HTMLElement | null) => void;
  requestFocus: () => void;
} {
  const node = useRef<HTMLElement | null>(null);
  const pending = useRef(false);

  useEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    node.current?.focus();
  }, [stepKey]);

  const focusRef = useCallback((element: HTMLElement | null) => {
    node.current = element;
  }, []);
  const requestFocus = useCallback(() => {
    pending.current = true;
  }, []);

  return { focusRef, requestFocus };
}

interface ToolBackButtonProps {
  onClick: () => void;
  disabled?: boolean;
  children?: ReactNode;
  className?: string;
}

/** 44px text button with a decorative arrow icon (no arrow glyph in the label). */
export function ToolBackButton({ onClick, disabled, children = 'Önceki soruya dön', className }: ToolBackButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        '-ml-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-btn px-2 text-sm font-semibold text-ink transition-colors hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-ink',
        className,
      )}
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {children}
    </button>
  );
}

interface ToolGatePanelProps {
  tool: string;
  toolPath: string;
  answeredCount: number;
  /** `checking` renders a quiet placeholder while the session is read. */
  state: Exclude<GateState, 'open'>;
  focusRef?: (node: HTMLElement | null) => void;
  onBack?: () => void;
}

/** Inline login panel that replaces the next question (or the result). */
export function ToolGatePanel({ tool, toolPath, answeredCount, state, focusRef, onBack }: ToolGatePanelProps) {
  if (state === 'checking') {
    return (
      <div role="status" className="rounded-card border border-line bg-white p-5 text-sm text-muted md:p-7">
        Oturumun kontrol ediliyor...
      </div>
    );
  }

  const answeredText =
    answeredCount > 0 ? `İlk ${answeredCount} soruyu yanıtladın. ` : '';

  return (
    <div data-pw="tool-gate" className="rounded-card border border-line bg-white p-5 shadow-float md:p-7">
      <h2
        ref={focusRef}
        tabIndex={-1}
        className="text-[clamp(1.25rem,2vw,1.5rem)] font-extrabold leading-snug tracking-[-0.02em] text-ink focus:outline-none"
      >
        Sonucunu görmek için ücretsiz giriş yap
      </h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted">
        {answeredText}Kalan soruları yanıtlamak ve kişisel sonucunu görmek için ücretsiz hesabınla giriş yap
        ya da birkaç saniyede üye ol. Girişten sonra kaldığın yerden devam edersin.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button
          href={buildRegisterHref(toolPath)}
          onClick={() => track('signup_click', { tool, mode: 'kayit' })}
        >
          Ücretsiz üye ol
        </Button>
        <Button
          href={buildLoginHref(toolPath)}
          variant="outline"
          onClick={() => track('signup_click', { tool, mode: 'giris' })}
        >
          Giriş yap
        </Button>
      </div>
      <p className="mt-5 text-xs leading-relaxed text-muted">
        Yanıtların yalnızca bu tarayıcı sekmesinde tutulur, sunucumuza gönderilmez ve sekmeyi kapatınca silinir.
      </p>
      {onBack ? (
        <div className="mt-5 border-t border-line pt-4">
          <ToolBackButton onClick={onBack} />
        </div>
      ) : null}
    </div>
  );
}
