'use client';

import Link from 'next/link';
import { useCallback, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Menu } from 'lucide-react';
import { WhatsAppIcon } from '@/components/icons/ContactIcons';
import { HEADER_DRAWER_ID, HeaderDrawer } from '@/components/layout/HeaderDrawer';
import { BrandLogo } from '@/components/site/BrandLogo';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { CONTACT_CHANNELS } from '@/constants/contact-channels';
import { HEADER_PRIMARY_LINKS, withoutHidden } from '@/constants/navigation';
import { useAuthUser } from '@/hooks/useAuthUser';
import { cn } from '@/lib/utils/cn';
import { SITE_NAME } from '@/lib/utils/constants';
import { REGISTER_HREF } from '@/lib/utils/safe-next';

const WHATSAPP_HREF =
  CONTACT_CHANNELS.find((channel) => channel.id === 'whatsapp')?.href ?? '/iletisim';

// Dark ink header: light text, bright brand-500 for the active marker (AA on ink).
const NAV_LINK =
  'whitespace-nowrap text-sm font-medium text-white/85 underline-offset-[10px] transition-colors hover:text-white xl:text-[15px] aria-[current=page]:text-white aria-[current=page]:underline aria-[current=page]:decoration-brand-500 aria-[current=page]:decoration-2';
// Desktop-only text actions on the right; below lg they live in the drawer.
const TEXT_ACTION =
  'hidden min-h-[44px] items-center gap-1.5 whitespace-nowrap text-sm font-medium text-white/85 transition-colors hover:text-white lg:inline-flex';

function isActivePath(pathname: string | null, href: string): boolean {
  return pathname === href || Boolean(pathname?.startsWith(`${href}/`));
}

interface HeaderProps {
  /** Sections without content (empty blog/rehber), left out of the menus. */
  hiddenHrefs?: readonly string[];
}

export function Header({ hiddenHrefs = [] }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, signOut } = useAuthUser(pathname);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerPathname, setDrawerPathname] = useState(pathname);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const isAuthed = status === 'authed';

  // Any route change (link, back/forward, redirect) closes the drawer.
  if (drawerPathname !== pathname) {
    setDrawerPathname(pathname);
    setIsDrawerOpen(false);
  }

  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const handleSignOut = async () => {
    await signOut();
    closeDrawer();
    router.refresh();
  };

  return (
    <>
      {/* brand-700 focus outline is under 3:1 on ink, so the header uses brand-500 */}
      <header className="sticky top-0 z-50 h-20 border-b border-ink-soft bg-ink text-white [&_*:focus-visible]:!outline-brand-500">
        <Container className="flex h-full items-center justify-between gap-6">
          <Link href="/" className="shrink-0">
            <BrandLogo variant="lockup" alt={SITE_NAME} eager imgClassName="h-14 w-auto" />
          </Link>

          <nav aria-label="Ana menü" className="hidden lg:block">
            <ul className="flex items-center gap-4 xl:gap-7">
              {withoutHidden(HEADER_PRIMARY_LINKS, hiddenHrefs).map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={isActivePath(pathname, href) ? 'page' : undefined}
                    className={NAV_LINK}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-4 xl:gap-5">
            {/* The auth slot keeps its width while the session is checked, so nothing jumps or flashes. */}
            <a
              href={WHATSAPP_HREF}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp Topluluğu"
              className={TEXT_ACTION}
            >
              <span aria-hidden="true" className="inline-flex">
                <WhatsAppIcon className="h-[18px] w-[18px]" />
              </span>
              <span className="sr-only xl:not-sr-only">WhatsApp</span>
            </a>

            <div
              className={cn(
                'hidden items-center justify-end gap-4 lg:flex lg:min-w-[12.5rem] xl:gap-5',
                status === 'loading' && 'invisible'
              )}
              aria-hidden={status === 'loading' ? true : undefined}
            >
              {isAuthed ? (
                <button type="button" onClick={handleSignOut} aria-label="Çıkış yap" className={TEXT_ACTION}>
                  Çıkış
                </button>
              ) : (
                <>
                  <Link href="/giris" className={TEXT_ACTION} tabIndex={status === 'loading' ? -1 : undefined}>
                    Giriş yap
                  </Link>
                  <Button
                    href={REGISTER_HREF}
                    size="sm"
                    arrow
                    className="inline-flex"
                    tabIndex={status === 'loading' ? -1 : undefined}
                  >
                    Üye Ol
                  </Button>
                </>
              )}
            </div>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={isDrawerOpen}
              aria-controls={isDrawerOpen ? HEADER_DRAWER_ID : undefined}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-btn bg-ink-soft px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700 lg:hidden"
            >
              <Menu aria-hidden="true" size={18} />
              Menü
            </button>
          </div>
        </Container>
      </header>

      {isDrawerOpen && (
        <HeaderDrawer
          pathname={pathname}
          authStatus={status}
          whatsappHref={WHATSAPP_HREF}
          onClose={closeDrawer}
          onSignOut={handleSignOut}
          returnFocusRef={menuButtonRef}
          hiddenHrefs={hiddenHrefs}
        />
      )}
    </>
  );
}
