import type { Metadata } from "next";
import React from "react";
import { headers } from "next/headers";
import { Cormorant_Garamond, DM_Sans, Manrope } from "next/font/google";
import { SiteChrome } from "@/components/SiteChrome";
import { ScriptSnippetRunner } from "@/components/ScriptSnippetRunner";
import { JsonLd } from "@/components/JsonLd";
import { getGlobalScripts } from "@/lib/settings-db";
import { resolveHeadJsonLdForRequest } from "@/lib/head-seo";
import { parseGlobalSnippets } from "@/lib/head-scripts";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-next-heading",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-next-nav",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-next-body",
  display: "swap",
});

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
    <html
      lang="en-CA"
      className={`${cormorant.variable} ${dmSans.variable} ${manrope.variable}`}
    >
      <head>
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
