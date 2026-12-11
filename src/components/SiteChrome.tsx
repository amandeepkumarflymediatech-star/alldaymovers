"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  URL_GUARD_CONFIG,
  isBypassedUrlPath,
  isMalformedUrlHash,
  isMalformedUrlPath,
  isMalformedUrlQuery,
} from "@/config/url-guard";
import { QuoteModalProvider } from "./QuoteModalContext";
import { SiteHeader } from "./SiteHeader";
import { QuoteModal } from "./QuoteModal";
import { SiteFooter } from "./SiteFooter";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isAdmin = pathname?.startsWith("/admin");

  useEffect(() => {
    const checkMalformedUrl = () => {
      const { hash, pathname: locPath, href } = window.location;
      if (
        locPath === "/404" ||
        locPath === URL_GUARD_CONFIG.notFoundPath ||
        isBypassedUrlPath(locPath)
      ) {
        return;
      }

      if (
        isMalformedUrlPath(href, locPath) ||
        isMalformedUrlQuery(href) ||
        isMalformedUrlHash(hash, href)
      ) {
        router.replace(URL_GUARD_CONFIG.notFoundPath);
      }
    };

    checkMalformedUrl();
    window.addEventListener("hashchange", checkMalformedUrl);
    return () => window.removeEventListener("hashchange", checkMalformedUrl);
  }, [pathname, router]);

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <link rel="stylesheet" href="/assets/css/style.css" precedence="default" />
      <QuoteModalProvider>
        <SiteHeader />
        <QuoteModal />
        {children}
        <SiteFooter />
      </QuoteModalProvider>
    </>
  );
}
