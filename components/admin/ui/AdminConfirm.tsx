'use client';

import { createContext, useCallback, useContext, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { AdminModal } from './AdminModal';
import { ADMIN_CONTROL_CLASS } from './AdminField';

export interface ConfirmOptions {
  title: string;
  message?: ReactNode;
  /** Button text, e.g. "Sil". Defaults to "Onayla". */
  confirmLabel?: string;
  cancelLabel?: string;
  /** `danger` for destructive actions (red button). */
  tone?: 'danger' | 'primary';
  /** The admin must type this word (e.g. "SIFIRLA") before the button enables. */
  typedConfirmation?: string;
}

export interface PromptOptions extends Omit<ConfirmOptions, 'typedConfirmation'> {
  label: string;
  placeholder?: string;
  defaultValue?: string;
  multiline?: boolean;
  /** Empty input keeps the button disabled. */
  required?: boolean;
  maxLength?: number;
}

type DialogState =
  | { kind: 'confirm'; options: ConfirmOptions; resolve: (value: boolean) => void }
  | { kind: 'prompt'; options: PromptOptions; resolve: (value: string | null) => void };

export interface ConfirmApi {
  /** Resolves true when the admin confirms, false on cancel, Escape or backdrop click. */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  /** Resolves with the entered text, or null when cancelled. */
  prompt: (options: PromptOptions) => Promise<string | null>;
}

const ConfirmContext = createContext<ConfirmApi | null>(null);

function ConfirmDialog({ state, onDone }: { state: DialogState; onDone: (value: boolean | string | null) => void }) {
  const inputId = useId();
  const hintId = useId();
  const [value, setValue] = useState(state.kind === 'prompt' ? (state.options.defaultValue ?? '') : '');
  const { options } = state;
  const typed = state.kind === 'confirm' ? state.options.typedConfirmation : undefined;
  const required = state.kind === 'prompt' && state.options.required;

  const canConfirm = typed ? value.trim() === typed : required ? value.trim().length > 0 : true;
  const cancel = () => onDone(state.kind === 'prompt' ? null : false);
  const submit = () => {
    if (!canConfirm) return;
    onDone(state.kind === 'prompt' ? value.trim() : true);
  };

  return (
    <AdminModal
      open
      onClose={cancel}
      title={options.title}
      footer={
        <>
          <Button type="button" variant="outline" onClick={cancel}>
            {options.cancelLabel ?? 'Vazgeç'}
          </Button>
          <Button
            type="submit"
            form={`${inputId}-form`}
            variant={options.tone === 'danger' ? 'danger' : 'primary'}
            disabled={!canConfirm}
          >
            {options.confirmLabel ?? 'Onayla'}
          </Button>
        </>
      }
    >
      <form
        id={`${inputId}-form`}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="space-y-4"
      >
        {options.message ? <div className="leading-relaxed text-ink">{options.message}</div> : null}
        {typed ? (
          <div>
            <label htmlFor={inputId} className="mb-2 block text-sm font-semibold text-ink">
              Onaylamak için <span className="font-mono">{typed}</span> yaz
            </label>
            <input
              id={inputId}
              className={ADMIN_CONTROL_CLASS}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
            />
          </div>
        ) : null}
        {state.kind === 'prompt' ? (
          <div>
            <label htmlFor={inputId} className="mb-2 block text-sm font-semibold text-ink">
              {state.options.label}
            </label>
            {state.options.multiline ? (
              <textarea
                id={inputId}
                className={`${ADMIN_CONTROL_CLASS} min-h-[120px] py-2`}
                value={value}
                maxLength={state.options.maxLength}
                placeholder={state.options.placeholder}
                aria-describedby={required ? hintId : undefined}
                onChange={(event) => setValue(event.target.value)}
              />
            ) : (
              <input
                id={inputId}
                className={ADMIN_CONTROL_CLASS}
                value={value}
                maxLength={state.options.maxLength}
                placeholder={state.options.placeholder}
                aria-describedby={required ? hintId : undefined}
                onChange={(event) => setValue(event.target.value)}
              />
            )}
            {required ? (
              <p id={hintId} className="mt-2 text-xs text-muted">
                Bu alan zorunlu.
              </p>
            ) : null}
          </div>
        ) : null}
      </form>
    </AdminModal>
  );
}

/** Mounts one confirmation dialog for the subtree; use `useConfirm()` to open it. */
export function AdminConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DialogState | null>(null);
  const keyRef = useRef(0);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        keyRef.current += 1;
        setState({ kind: 'confirm', options, resolve });
      }),
    [],
  );
  const prompt = useCallback(
    (options: PromptOptions) =>
      new Promise<string | null>((resolve) => {
        keyRef.current += 1;
        setState({ kind: 'prompt', options, resolve });
      }),
    [],
  );
  const api = useMemo(() => ({ confirm, prompt }), [confirm, prompt]);

  const done = (value: boolean | string | null) => {
    if (!state) return;
    if (state.kind === 'confirm') state.resolve(Boolean(value));
    else state.resolve(typeof value === 'string' ? value : null);
    setState(null);
  };

  return (
    <ConfirmContext.Provider value={api}>
      {children}
      {state ? <ConfirmDialog key={keyRef.current} state={state} onDone={done} /> : null}
    </ConfirmContext.Provider>
  );
}

/** Confirmation and text-input dialogs built on AdminModal (replaces window.confirm / prompt). */
export function useConfirm(): ConfirmApi {
  const api = useContext(ConfirmContext);
  if (!api) throw new Error('useConfirm must be used inside AdminConfirmProvider');
  return api;
}
