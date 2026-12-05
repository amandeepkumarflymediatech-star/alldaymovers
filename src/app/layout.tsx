import type { Metadata } from "next";
import React from "react";
import { SiteChrome } from "@/components/SiteChrome";
import { ScriptSnippetRunner } from "@/components/ScriptSnippetRunner";
import { getGlobalScripts } from "@/lib/settings-db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL("https://alldaymovers.ca"),
  title: {
    default: "Best Movers in Calgary | Moving Company in Alberta | AllDay Movers",
    template: "%s",
  },
  description:
    "All Day Movers is a family-owned moving company in Calgary. Our team of professional packers and movers specializes in commercial and residential moves.",
  verification: {
    google: "cfreGm_02ZN4y8BkbtDjRMseIVmUDT7NqXV1KAls00c",
  },
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png" },
      { url: "/favicon.ico", type: "image/x-icon" },
    ],
    shortcut: "/favicon.ico",
    apple: "/favicon.png",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { globalHeadScripts, globalFooterScripts } = await getGlobalScripts();

  return (
    <html lang="en-CA">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,500&family=Manrope:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/assets/css/style.css" />
      </head>
      <body>
        <ScriptSnippetRunner html={globalHeadScripts} target="head" />
        <SiteChrome>{children}</SiteChrome>
        <ScriptSnippetRunner html={globalFooterScripts} target="footer" />
      </body>
    </html>
  );
}
