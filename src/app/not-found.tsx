import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { OpenQuoteButton } from "@/components/OpenQuoteButton";

export const metadata: Metadata = {
  title: "404 — Page Not Found | AllDay Movers",
  description:
    "The page you requested could not be found. Explore AllDay Movers Calgary services or request a free moving quote.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <main id="mainContent">
      <section style={{ padding: "90px 0", textAlign: "center" }}>
        <div className="site-container" style={{ maxWidth: "620px" }}>
          <div className="section-subtitle">Page Not Found</div>
          <h1 className="section-title" style={{ marginBottom: "14px" }}>
            404 — We Couldn&apos;t Find That Page
          </h1>
          <p className="section-desc" style={{ marginBottom: "28px" }}>
            The page you requested may have moved, or the URL may be mistyped.
            Explore our Calgary moving services or request a free quote below.
          </p>
          <div
            style={{
              display: "flex",
              gap: "12px",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <Link href="/" className="btn-primary">
              <span>Back to Homepage</span>
            </Link>
            <OpenQuoteButton className="btn-footer-call">
              <span>Get a Free Quote</span>
            </OpenQuoteButton>
          </div>
        </div>
      </section>
    </main>
  );
}
