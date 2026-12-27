"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { getCookieConsent } from "./cookie-consent";

export function GoogleAnalytics({ gaId }: { gaId?: string }) {
  const [hasConsent, setHasConsent] = useState(false);

  useEffect(() => {
    function checkConsent() {
      const consent = getCookieConsent();
      setHasConsent(Boolean(consent && consent.analytics));
    }

    checkConsent();
    window.addEventListener("tathya_consent_updated", checkConsent);
    return () => window.removeEventListener("tathya_consent_updated", checkConsent);
  }, []);

  if (!gaId || !hasConsent) return null;

  return (
    <>
      <Script
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
      />
      <Script
        id="google-analytics-init"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${gaId}', {
              page_path: window.location.pathname,
              anonymize_ip: true
            });
          `,
        }}
      />
    </>
  );
}
