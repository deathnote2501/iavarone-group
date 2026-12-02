// Copie identique dans les cinq vitrines, source : iac_iavarone-conseil, ne pas modifier dans un seul dépôt.
"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function CompteurVisites() {
  const pathname = usePathname();
  const previous = useRef<{ pathname: string; url: string } | null>(null);

  useEffect(() => {
    if (!pathname) return;
    const prerenderDocument = document as Document & { prerendering?: boolean };

    function reportView() {
      if (!pathname || previous.current?.pathname === pathname) return;
      const referrer = previous.current?.url ?? document.referrer;
      const page = new URL(window.location.href);
      previous.current = { pathname, url: page.href };
      if (pathname.startsWith("/admin") || pathname.startsWith("/api")) return;
      const browser = navigator as Navigator & { globalPrivacyControl?: boolean };
      if (browser.doNotTrack === "1" || browser.globalPrivacyControl === true) return;

      // Transmet seulement le domaine référent et les paramètres de campagne autorisés.
      const campaign = new URL(page.origin);
      for (const key of ["src", "utm_source", "utm_medium"]) {
        const value = page.searchParams.get(key);
        if (value !== null) campaign.searchParams.set(key, value);
      }
      const json = JSON.stringify({
        p: pathname,
        r: referrer ? new URL(referrer).origin : "",
        u: campaign.href,
        wd: navigator.webdriver === true,
      });
      const body = new Blob([json], { type: "text/plain" });
      if (!navigator.sendBeacon?.("/api/compteur", body)) {
        void fetch("/api/compteur", {
          method: "POST",
          body,
          keepalive: true,
          credentials: "omit",
        }).catch(() => undefined);
      }
    }

    if (!prerenderDocument.prerendering) {
      reportView();
      return;
    }
    prerenderDocument.addEventListener("prerenderingchange", reportView, { once: true });
    return () => prerenderDocument.removeEventListener("prerenderingchange", reportView);
  }, [pathname]);

  return null;
}
