import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getAllLocationsAsync } from "@/lib/site-data";
import {
  getFaqDisplaySettings,
  listFaqs,
  upsertFaqPageSchema,
} from "@/lib/faqs-db";
import { LOCATIONS_BASE_SCHEMA } from "@/lib/head-seo";
import { HeadJsonLdSync } from "@/components/HeadJsonLdSync";
import { DynamicFaqSection } from "@/components/DynamicFaqSection";
import { OpenQuoteButton } from "@/components/OpenQuoteButton";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Moving Locations & Service Areas Across Alberta | All Day Movers",
  description:
    "All Day Movers provides residential, commercial, and long-distance moving services across Calgary, Edmonton, Red Deer, Airdrie, Cochrane, Okotoks, Banff, Canmore, and 25+ Alberta communities.",
  keywords:
    "Alberta moving locations, Calgary movers service areas, Edmonton movers, Red Deer movers, Airdrie movers, Banff movers, All Day Movers",
  alternates: {
    canonical: "https://alldaymovers.ca/locations/",
  },
  openGraph: {
    title: "Moving Locations & Service Areas Across Alberta | All Day Movers",
    description:
      "Local and long-distance moving crews serving Calgary and 25+ communities across Alberta and Canada.",
    url: "https://alldaymovers.ca/locations/",
    type: "website",
    images: [{ url: "/assets/images/logo.png" }],
  },
};

export default async function LocationsPage() {
  const [locations, faqSettings] = await Promise.all([
    getAllLocationsAsync(),
    getFaqDisplaySettings(),
  ]);

  const showDynamicFaqs = faqSettings.scope !== "home_and_faqs";
  const faqs = showDynamicFaqs
    ? await listFaqs({ activeOnly: true, otherPagesOnly: true })
    : [];
  const schema = showDynamicFaqs
    ? upsertFaqPageSchema(LOCATIONS_BASE_SCHEMA, faqs)
    : LOCATIONS_BASE_SCHEMA;

  return (
    <>
      <HeadJsonLdSync schemas={schema} />
      <main id="mainContent">
        <section
          className="hero-showcase"
          style={{ paddingTop: "64px", paddingBottom: "64px" }}
        >
          <div className="site-container">
            <div style={{ maxWidth: "780px" }}>
              <div className="hero-pill">
                <span>Alberta &amp; Canada-Wide Coverage</span>
              </div>
              <h1 className="hero-title" style={{ marginBottom: "16px" }}>
                Moving <span className="gold">Locations</span> &amp; Service Areas
              </h1>
              <p className="hero-lead" style={{ marginBottom: "24px" }}>
                Headquartered in Calgary, AB, All Day Movers dispatches licensed,
                insured residential and commercial moving crews across{" "}
                {locations.length} Alberta communities and coast-to-coast
                interprovincial routes.
              </p>
              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                <OpenQuoteButton className="btn-primary">
                  <span>Request a Free Quote</span>
                </OpenQuoteButton>
                <a href="tel:5878399052" className="btn-footer-call">
                  <span>Call 587-839-9052</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {showDynamicFaqs && faqs.length > 0 && faqSettings.position === "top" && (
          <DynamicFaqSection faqs={faqs} settings={faqSettings} />
        )}

        <section style={{ padding: "64px 0", background: "#f8fafc" }}>
          <div className="site-container">
            <div className="section-head" style={{ marginBottom: "40px" }}>
              <div className="section-subtitle">Alberta Service Network</div>
              <h2 className="section-title">
                Cities &amp; Communities We Serve
              </h2>
              <p className="section-desc">
                Select your city below to view local moving routes, pricing
                options, and dedicated dispatch coverage.
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
                gap: "20px",
              }}
            >
              {locations.map((loc) => (
                <Link
                  key={loc.slug}
                  href={loc.route}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "14px",
                    padding: "24px",
                    textDecoration: "none",
                    color: "#0f172a",
                    boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.06em",
                        color: "#b45309",
                        marginBottom: "8px",
                      }}
                    >
                      {loc.isLongDistance ? "Long Distance Hub" : "Alberta Moving"}
                    </div>
                    <h3
                      style={{
                        fontSize: "20px",
                        fontWeight: 700,
                        marginBottom: "10px",
                        color: "#0f172a",
                      }}
                    >
                      {loc.isLongDistance
                        ? `Long Distance Movers in ${loc.city}`
                        : `Movers in ${loc.city}, AB`}
                    </h3>
                    <p
                      style={{
                        fontSize: "14px",
                        lineHeight: 1.6,
                        color: "#475569",
                        marginBottom: "16px",
                      }}
                    >
                      {loc.description}
                    </p>
                  </div>
                  <span
                    style={{
                      fontSize: "14px",
                      fontWeight: 700,
                      color: "#d4a017",
                    }}
                  >
                    View {loc.city} Moving Services &rarr;
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {showDynamicFaqs &&
          faqs.length > 0 &&
          faqSettings.position === "bottom" && (
            <DynamicFaqSection faqs={faqs} settings={faqSettings} />
          )}
      </main>
    </>
  );
}
