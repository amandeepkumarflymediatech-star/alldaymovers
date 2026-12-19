"use client";

import React, { useEffect, useRef } from "react";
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
import { ChristmasSnowfall } from "./ChristmasTheme";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const prevPathnameRef = useRef<string | null>(pathname);
  const isAdmin = pathname?.startsWith("/admin");

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      if (!window.location.hash) {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        const rafId = window.requestAnimationFrame(() => {
          window.scrollTo({ top: 0, left: 0, behavior: "instant" });
        });
        return () => window.cancelAnimationFrame(rafId);
      }
    }
  }, [pathname]);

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
        <ChristmasSnowfall />
        <SiteHeader />
        <QuoteModal />
        {children}
        <SiteFooter />
      </QuoteModalProvider>
      <link
        rel="stylesheet"
        href="/assets/css/christmas-theme.css?v=9"
        precedence="christmas"
      />
    </>
  );
}
