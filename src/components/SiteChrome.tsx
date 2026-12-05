"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { QuoteModalProvider } from "./QuoteModalContext";
import { SiteHeader } from "./SiteHeader";
import { QuoteModal } from "./QuoteModal";
import { SiteFooter } from "./SiteFooter";

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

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
