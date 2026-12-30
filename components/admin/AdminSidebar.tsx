'use client';

import { Suspense, useEffect, useRef, useState, type MouseEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils/cn';
import { badgeCountsFromSummary } from '@/lib/admin/summary';
import { ACTIVE_SOFTWARE_HUB_SECTIONS } from '@/constants/adminSoftwareHubSections';
import {
  ADMIN_HOME_ITEM,
  ADMIN_NAV_GROUPS,
  CORNER_SCOPE_HREF,
  findAdminNavItem,
  type AdminNavItem,
} from '@/constants/adminNav';
import { TONE_STYLES } from '@/components/site/tones';
import { getTrapTarget } from '@/components/layout/useDrawerA11y';
import { useAdminSession, useAdminSummary, useUnsavedChanges } from '@/components/admin/AdminSessionContext';

/** Id of the sidebar element; the mobile menu button points aria-controls at it. */
export const ADMIN_SIDEBAR_ID = 'admin-sidebar';

const SOFTWARE_HUB_HREF = '/admin/software-hub';

interface AdminSidebarProps {
  /** Mobil drawer açık mı (layout shell yönetir). */
  mobileOpen: boolean;
  onClose: () => void;
}

/** Reports `?section=` changes (soft navigations included); Suspense-wrapped by the caller. */
function SectionParamWatcher({ onChange }: { onChange: (section: string | null) => void }) {
  const section = useSearchParams().get('section');
  useEffect(() => {
    onChange(section);
  }, [onChange, section]);
  return null;
}

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        'ml-1 inline-flex min-w-5 items-center justify-center rounded-full border px-1.5 py-0.5 text-[11px] font-bold',
        TONE_STYLES.red.tint,
        TONE_STYLES.red.border,
        TONE_STYLES.red.text,
      )}
    >
      <span className="sr-only">Bekleyen: </span>
      {count > 99 ? '99+' : count}
    </span>
  );
}

export function AdminSidebar({ mobileOpen, onClose }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { scope, actor, logout } = useAdminSession();
  const { summary } = useAdminSummary();
  const { hasUnsavedChanges, confirmLeave } = useUnsavedChanges();
  const asideRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const badges = badgeCountsFromSummary(summary);
  const currentItem = findAdminNavItem(pathname);
  const onSoftwareHub = pathname === SOFTWARE_HUB_HREF || pathname.startsWith(`${SOFTWARE_HUB_HREF}/`);

  // Active Etkinlikler sub-section from `?section=` (SectionParamWatcher follows query changes).
  const [activeSection, setActiveSection] = useState<string | null>(null);

  // Mobile drawer a11y: focus moves in, Escape closes, Tab stays inside, focus returns on close.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!mobileOpen) return;
    const panel = asideRef.current;
    const returnTarget = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')).filter(
        (element) => element.getClientRects().length > 0,
      );
      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const target = getTrapTarget(focusables, active, event.shiftKey);
      if (target || focusables.length === 0) event.preventDefault();
      target?.focus();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      returnTarget?.focus();
    };
  }, [mobileOpen]);

  /** Link click: ask first when a form has unsaved changes. */
  function guardedNavigate(event: MouseEvent<HTMLAnchorElement>, href: string, after?: () => void) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    if (!hasUnsavedChanges()) {
      after?.();
      onClose();
      return;
    }
    event.preventDefault();
    void confirmLeave().then((ok) => {
      if (!ok) return;
      after?.();
      onClose();
      router.push(href);
    });
  }

  async function handleLogout() {
    if (!(await confirmLeave())) return;
    onClose();
    await logout();
  }

  const groups =
    scope === 'corner'
      ? ADMIN_NAV_GROUPS.map((group) => ({
          ...group,
          items: group.items.filter((item) => item.href === CORNER_SCOPE_HREF),
        })).filter((group) => group.items.length > 0)
      : ADMIN_NAV_GROUPS;

  function renderItem(item: AdminNavItem) {
    const isSoftwareHub = item.href === SOFTWARE_HUB_HREF;
    const onRoute = currentItem?.href === item.href;
    // Etkinlikler is "active" on its list page; on a section page the sub-link is highlighted.
    const active = isSoftwareHub ? onRoute && !activeSection : onRoute;
    const badgeCount = item.badgeKey ? (badges[item.badgeKey] ?? 0) : 0;

    return (
      <li key={item.href}>
        <Link
          href={item.href}
          onClick={(event) => guardedNavigate(event, item.href, isSoftwareHub ? () => setActiveSection(null) : undefined)}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'group relative flex min-h-[44px] items-center gap-3 rounded-btn px-3 py-2 transition-colors',
            active ? 'bg-brand-50 text-brand-800' : 'text-muted hover:bg-band hover:text-ink',
          )}
        >
          {active ? <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-brand-600" aria-hidden="true" /> : null}
          <span className={cn('shrink-0 transition-colors', active ? TONE_STYLES[item.tone].text : 'text-muted')}>
            {item.icon}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold leading-tight">{item.label}</span>
            <span className="block truncate text-[11px] text-muted">{item.description}</span>
          </span>
          <Badge count={badgeCount} />
        </Link>

        {isSoftwareHub && onSoftwareHub ? (
          <ul className="ml-4 mt-1 space-y-0.5 border-l border-line pl-3">
            {ACTIVE_SOFTWARE_HUB_SECTIONS.map((section) => {
              const sectionActive = activeSection === section.key;
              const href = `${SOFTWARE_HUB_HREF}?section=${section.key}`;
              return (
                <li key={section.key}>
                  <Link
                    href={href}
                    onClick={(event) => guardedNavigate(event, href, () => setActiveSection(section.key))}
                    aria-current={sectionActive ? 'page' : undefined}
                    className={cn(
                      'flex min-h-[44px] items-center truncate rounded-tile px-3 text-[13px] transition-colors',
                      sectionActive ? 'bg-brand-50 font-semibold text-brand-800' : 'text-muted hover:bg-band hover:text-ink',
                    )}
                  >
                    {section.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : null}
      </li>
    );
  }

  const homeActive = pathname === ADMIN_HOME_ITEM.href;

  return (
    <>
      {mobileOpen ? <div className="fixed inset-0 z-30 bg-ink/40 lg:hidden" onClick={onClose} aria-hidden="true" /> : null}

      <Suspense fallback={null}>
        <SectionParamWatcher onChange={setActiveSection} />
      </Suspense>

      <aside
        ref={asideRef}
        id={ADMIN_SIDEBAR_ID}
        aria-label="Admin menüsü"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-line bg-white transition-[transform,visibility] duration-300 lg:visible lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : 'invisible -translate-x-full',
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-line px-5 py-4">
          <Link href="/admin" className="flex items-center" onClick={(event) => guardedNavigate(event, '/admin')}>
            <Image
              src="/almanya101header.png"
              alt="almanya101 admin ana sayfa"
              width={150}
              height={35}
              priority
              className="h-8 w-auto object-contain"
            />
          </Link>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-btn text-muted transition-colors hover:bg-band hover:text-ink lg:hidden"
            aria-label="Menüyü kapat"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Admin bölümleri">
          {scope !== 'corner' ? (
            <ul className="mb-4">
              <li>
                <Link
                  href={ADMIN_HOME_ITEM.href}
                  onClick={(event) => guardedNavigate(event, ADMIN_HOME_ITEM.href)}
                  aria-current={homeActive ? 'page' : undefined}
                  className={cn(
                    'relative flex min-h-[44px] items-center gap-3 rounded-btn px-3 py-2 text-sm font-semibold transition-colors',
                    homeActive ? 'bg-brand-50 text-brand-800' : 'text-muted hover:bg-band hover:text-ink',
                  )}
                >
                  {homeActive ? <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-brand-600" aria-hidden="true" /> : null}
                  <span className={cn('shrink-0', homeActive ? 'text-brand-700' : 'text-muted')}>{ADMIN_HOME_ITEM.icon}</span>
                  {ADMIN_HOME_ITEM.label}
                </Link>
              </li>
            </ul>
          ) : null}

          {groups.map((group) => (
            <section key={group.key} aria-labelledby={`admin-nav-${group.key}`} className="mb-4 last:mb-0">
              <p id={`admin-nav-${group.key}`} className="px-3 pb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
                {group.label}
              </p>
              <ul className="space-y-0.5">{group.items.map(renderItem)}</ul>
            </section>
          ))}
        </nav>

        <div className="border-t border-line p-3">
          {actor ? (
            <p className="truncate px-3 pb-2 text-xs text-muted">
              Oturum: <span className="font-semibold text-ink">{actor}</span>
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => void handleLogout()}
            className={cn(
              'flex min-h-[44px] w-full items-center gap-3 rounded-btn px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-band',
              TONE_STYLES.red.text,
            )}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="h-5 w-5" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
            </svg>
            Çıkış Yap
          </button>
        </div>
      </aside>
    </>
  );
}
