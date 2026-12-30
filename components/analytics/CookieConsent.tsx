'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { CONSENT_EVENT, readConsent, writeConsent } from '@/lib/analytics/consent';
import { isPrivateAnalyticsPath } from '@/lib/analytics/private-paths';

const TEXT_LINK_CLASSES =
  'font-semibold text-ink underline underline-offset-4 transition-colors hover:text-brand-700';

/**
 * Compact consent bar. "Reddet" and "Kabul et" carry the same weight; the
 * choice is kept and can be withdrawn from the footer ("Çerez tercihleri").
 * Google Analytics and Microsoft Clarity load only after "Kabul et";
 * GoatCounter counts page views without cookies and needs no consent.
 */
export function CookieConsent() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const sync = () => setVisible(readConsent() === null);
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, []);

  if (!visible || isPrivateAnalyticsPath(pathname)) return null;

  return (
    <div
      role="region"
      aria-label="Çerez ve analitik tercihleri"
      className="cookie-consent fixed inset-x-0 bottom-0 z-[60] border-t border-line bg-white text-ink"
    >
      <Container className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <p className="max-w-3xl text-[13px] leading-5 text-muted sm:text-sm">
          İzin verirsen Google Analytics ve Microsoft Clarity ile siteyi nasıl kullandığını ölçeriz.
          Zorunlu çerezler ve çerezsiz sayım (GoatCounter) her zaman açıktır.{' '}
          <Link href="/cerez-politikasi" className={TEXT_LINK_CLASSES}>
            Ayrıntılar
          </Link>
        </p>
        <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">
          <Button type="button" variant="outline" className="border-ink" onClick={() => writeConsent(false)}>
            Reddet
          </Button>
          <Button type="button" variant="outline" className="border-ink" onClick={() => writeConsent(true)}>
            Kabul et
          </Button>
        </div>
      </Container>
    </div>
  );
}
