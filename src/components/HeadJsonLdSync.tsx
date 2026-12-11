"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Keeps <script type="application/ld+json"> inside <head> synchronized during
 * Next.js client-side soft navigations. Initial SSR already outputs JSON-LD
 * directly inside <head> via RootLayout, so initial mount is skipped.
 */
export function HeadJsonLdSync({
  schemas,
}: {
  schemas: Array<Record<string, unknown>>;
}) {
  const pathname = usePathname();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    document
      .head
      .querySelectorAll('script[type="application/ld+json"][data-adm-jsonld]')
      .forEach((el) => el.remove());

    if (!schemas || schemas.length === 0) return;

    for (const schema of schemas) {
      const s = document.createElement("script");
      s.type = "application/ld+json";
      s.setAttribute("data-adm-jsonld", "client");
      s.text = JSON.stringify(schema);
      document.head.appendChild(s);
    }
  }, [pathname, schemas]);

  return null;
}
