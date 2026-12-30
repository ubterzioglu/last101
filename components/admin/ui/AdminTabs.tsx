'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export interface AdminTabItem {
  key: string;
  label: string;
  /** Optional count shown after the label (e.g. open reports). */
  count?: number;
}

export interface AdminTabsProps {
  tabs: readonly AdminTabItem[];
  active: string;
  onChange: (key: string) => void;
  /** Prefix for the tab and panel ids; pair with `<AdminTabPanel idBase=... />`. */
  idBase: string;
  /** Sekme listesi için erişilebilir ad. */
  ariaLabel?: string;
  className?: string;
}

export function adminTabId(idBase: string, key: string): string {
  return `${idBase}-tab-${key}`;
}

export function adminTabPanelId(idBase: string): string {
  return `${idBase}-panel`;
}

/**
 * ARIA tabs: `role="tablist"` with one `role="tab"` per item. Only the active tab is in the Tab
 * order; Left/Right/Home/End move between tabs and select them. The content goes in
 * `AdminTabPanel` with the same `idBase`.
 */
export function AdminTabs({ tabs, active, onChange, idBase, ariaLabel, className }: AdminTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);

  function focusTab(index: number) {
    const tab = tabs[(index + tabs.length) % tabs.length];
    if (!tab) return;
    onChange(tab.key);
    listRef.current?.querySelector<HTMLButtonElement>(`#${CSS.escape(adminTabId(idBase, tab.key))}`)?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex((tab) => tab.key === active);
    if (event.key === 'ArrowRight') focusTab(index + 1);
    else if (event.key === 'ArrowLeft') focusTab(index - 1);
    else if (event.key === 'Home') focusTab(0);
    else if (event.key === 'End') focusTab(tabs.length - 1);
    else return;
    event.preventDefault();
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn('flex gap-x-6 overflow-x-auto border-b border-line', className)}
    >
      {tabs.map((tab) => {
        const selected = tab.key === active;
        return (
          <button
            key={tab.key}
            id={adminTabId(idBase, tab.key)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={adminTabPanelId(idBase)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.key)}
            className={cn(
              '-mb-px inline-flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-1 text-sm font-semibold transition-colors',
              selected ? 'border-brand-700 text-brand-800' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {tab.label}
            {typeof tab.count === 'number' && tab.count > 0 ? (
              <span className="rounded-full bg-band px-2 py-0.5 text-[11px] font-bold text-ink">{tab.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export interface AdminTabPanelProps {
  idBase: string;
  active: string;
  children: ReactNode;
  className?: string;
}

/** Content of the active tab (`role="tabpanel"`, labelled by the active tab). */
export function AdminTabPanel({ idBase, active, children, className }: AdminTabPanelProps) {
  return (
    <div
      id={adminTabPanelId(idBase)}
      role="tabpanel"
      aria-labelledby={adminTabId(idBase, active)}
      tabIndex={0}
      className={cn('focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700/40', className)}
    >
      {children}
    </div>
  );
}
