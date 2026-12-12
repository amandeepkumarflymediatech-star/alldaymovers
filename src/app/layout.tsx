import type { Metadata } from "next";
import React from "react";
import { headers } from "next/headers";
import { SiteChrome } from "@/components/SiteChrome";
import { ScriptSnippetRunner } from "@/components/ScriptSnippetRunner";
import { JsonLd } from "@/components/JsonLd";
import { getGlobalScripts } from "@/lib/settings-db";
import { resolveHeadJsonLdForRequest } from "@/lib/head-seo";
import { parseGlobalSnippets } from "@/lib/head-scripts";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL("https://alldaymovers.ca"),
  title: {
    default: "Best Movers in Calgary | Moving Company in Alberta | AllDay Movers",
    template: "%s",
  },
  description:
    "All Day Movers is a family-owned moving company in Calgary. Our team of professional packers and movers specializes in commercial and residential moves.",
  keywords:
    "Calgary movers, moving company Calgary, residential movers Calgary, commercial movers Alberta, long distance movers Canada, All Day Movers",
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
  const reqHeaders = await headers();
  const pathname = reqHeaders.get("x-pathname") || "/";
  const search = reqHeaders.get("x-search") || "";
  const isAdmin = pathname.startsWith("/admin");

  const [{ globalHeadScripts, globalFooterScripts }, headJsonLd] =
    await Promise.all([
      isAdmin
        ? Promise.resolve({ globalHeadScripts: "", globalFooterScripts: "" })
        : getGlobalScripts(),
      isAdmin ? Promise.resolve([]) : resolveHeadJsonLdForRequest(pathname, search),
    ]);

  const { headTags, bodyNonScriptHtml } = isAdmin
    ? { headTags: [], bodyNonScriptHtml: "" }
    : parseGlobalSnippets(globalHeadScripts, globalFooterScripts);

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
        <JsonLd schemas={headJsonLd} />
        {headTags.map((item, idx) => {
          const key = `adm-head-${idx}`;
          if (item.tag === "script") {
            const scriptProps =
              item.attrs as React.ScriptHTMLAttributes<HTMLScriptElement>;
            const hasSrc =
              typeof scriptProps.src === "string" && scriptProps.src.length > 0;
            return hasSrc ? (
              <script key={key} {...scriptProps} />
            ) : (
              <script
                key={key}
                {...scriptProps}
                dangerouslySetInnerHTML={{ __html: item.content }}
              />
            );
          }
          if (item.tag === "style") {
            const styleProps =
              item.attrs as React.StyleHTMLAttributes<HTMLStyleElement>;
            return (
              <style
                key={key}
                {...styleProps}
                dangerouslySetInnerHTML={{ __html: item.content }}
              />
            );
          }
          if (item.tag === "meta") {
            const metaProps =
              item.attrs as React.MetaHTMLAttributes<HTMLMetaElement>;
            return <meta key={key} {...metaProps} />;
          }
          const linkProps =
            item.attrs as React.LinkHTMLAttributes<HTMLLinkElement>;
          return <link key={key} {...linkProps} />;
        })}
      </head>
      <body>
        <SiteChrome>{children}</SiteChrome>
        {bodyNonScriptHtml ? (
          <ScriptSnippetRunner html={bodyNonScriptHtml} target="footer" />
        ) : null}
      </body>
    </html>
  );
}
