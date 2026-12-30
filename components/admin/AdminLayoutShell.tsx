'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AdminSidebar, ADMIN_SIDEBAR_ID } from '@/components/admin/AdminSidebar';
import {
  AdminSessionProvider,
  AdminSummaryProvider,
  UnsavedChangesProvider,
  useAdminSession,
} from '@/components/admin/AdminSessionContext';
import { AdminConfirmProvider } from '@/components/admin/ui/AdminConfirm';
import { AdminToastProvider } from '@/components/admin/ui/AdminToast';
import { CORNER_SCOPE_HREF, findAdminNavItem } from '@/constants/adminNav';
import { buildLoginRedirect } from '@/lib/admin/adminFetch';

function FullPageMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-page px-4 text-sm text-muted" role="status">
      {children}
    </div>
  );
}

/**
 * The admin gate runs here, once: the session comes from GET /api/admin/session (HttpOnly
 * cookie). `/admin` renders the login form itself when there is no session; every other admin
 * page redirects to `/admin?next=...`. A corner-scoped session (legacy blog password) may only
 * open the blog section. API routes enforce the same rules server-side.
 */
function AdminFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '/admin';
  const router = useRouter();
  const { status, scope } = useAdminSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isLoginRoute = pathname === '/admin';
  const cornerBlocked = status === 'authed' && scope === 'corner' && !pathname.startsWith(CORNER_SCOPE_HREF);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (status === 'anonymous' && !isLoginRoute) {
      router.replace(buildLoginRedirect(`${pathname}${window.location.search}`, { expired: false }));
    }
  }, [isLoginRoute, pathname, router, status]);

  useEffect(() => {
    if (cornerBlocked) router.replace(CORNER_SCOPE_HREF);
  }, [cornerBlocked, router]);

  if (status === 'checking') return <FullPageMessage>Admin oturumu doğrulanıyor...</FullPageMessage>;
  if (status === 'anonymous') {
    return isLoginRoute ? <>{children}</> : <FullPageMessage>Giriş sayfasına yönlendiriliyor...</FullPageMessage>;
  }
  if (cornerBlocked) return <FullPageMessage>Yönlendiriliyor...</FullPageMessage>;

  const sectionLabel = findAdminNavItem(pathname)?.label ?? 'Admin Paneli';

  return (
    <div className="min-h-screen bg-page text-ink">
      <AdminSidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div
        className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-white px-4 py-2 lg:hidden"
        inert={mobileOpen}
      >
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-btn border border-line bg-white text-ink transition-colors hover:bg-band"
          aria-label="Menüyü aç"
          aria-expanded={mobileOpen}
          aria-controls={ADMIN_SIDEBAR_ID}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5" aria-hidden="true">
            <path d="M3 12h18M3 6h18M3 18h18" />
          </svg>
        </button>
        <span className="min-w-0 truncate text-sm font-semibold text-ink">{sectionLabel}</span>
      </div>

      {/* `data-admin-main` lets globals.css restore the sidebar gutter that the
          `body[data-admin] main { margin: 0 }` reset would otherwise strip.
          While the mobile drawer is open the page behind it is inert. */}
      <div data-admin-main className="min-w-0 lg:ml-[264px]" inert={mobileOpen}>
        {children}
      </div>
    </div>
  );
}

export function AdminLayoutShell({ children }: { children: ReactNode }) {
  // Hide the public site header/footer while the admin panel is mounted.
  useEffect(() => {
    document.body.setAttribute('data-admin', 'true');
    return () => {
      document.body.removeAttribute('data-admin');
    };
  }, []);

  return (
    <AdminToastProvider>
      <AdminConfirmProvider>
        <AdminSessionProvider>
          <AdminSummaryProvider>
            <UnsavedChangesProvider>
              <AdminFrame>{children}</AdminFrame>
            </UnsavedChangesProvider>
          </AdminSummaryProvider>
        </AdminSessionProvider>
      </AdminConfirmProvider>
    </AdminToastProvider>
  );
}
