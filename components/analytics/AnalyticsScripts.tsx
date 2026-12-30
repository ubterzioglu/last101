'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CONSENT_EVENT, readConsent } from '@/lib/analytics/consent';
import { isPrivateAnalyticsPath } from '@/lib/analytics/private-paths';
import { GA_MEASUREMENT_ID, trackPageView } from '@/lib/analytics/track';

const GOATCOUNTER_ENDPOINT = 'https://almanya101de.goatcounter.com/count';
// Page views are counted from the router below, so client navigations count too.
const GOATCOUNTER_SETTINGS = JSON.stringify({ no_onload: true });

/**
 * GoatCounter counts page views without cookies or personal data and loads
 * for every visitor. Google Analytics and Microsoft Clarity load only after
 * explicit analytics consent. Nothing loads or fires on private paths
 * (admin, member dashboard, columnist panels).
 */
export function AnalyticsScripts() {
  const pathname = usePathname();
  const isPrivate = isPrivateAnalyticsPath(pathname);
  const [granted, setGranted] = useState(false);
  const [goatCounterReady, setGoatCounterReady] = useState(false);

  useEffect(() => {
    const sync = () => setGranted(readConsent()?.analytics === true);
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, []);

  useEffect(() => {
    if (goatCounterReady && pathname && !isPrivate) trackPageView(pathname);
  }, [goatCounterReady, pathname, isPrivate]);

  // A script loaded on a public page stays in memory after a client
  // navigation; GA's own opt-out flag keeps it quiet on private paths.
  useEffect(() => {
    (window as unknown as Record<string, unknown>)[`ga-disable-${GA_MEASUREMENT_ID}`] = isPrivate;
  }, [isPrivate]);

  if (isPrivate) return null;

  return (
    <>
      <Script
        id="goatcounter"
        src="https://gc.zgo.at/count.js"
        data-goatcounter={GOATCOUNTER_ENDPOINT}
        data-goatcounter-settings={GOATCOUNTER_SETTINGS}
        strategy="afterInteractive"
        onReady={() => setGoatCounterReady(true)}
      />
      {granted ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}');`}
          </Script>
          <Script id="microsoft-clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","walpfs3c2q");`}
          </Script>
        </>
      ) : null}
    </>
  );
}
