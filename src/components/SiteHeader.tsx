"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuoteModal } from "./QuoteModalContext";
import {
  ChristmasHolidayRibbon,
  ChristmasSantaHat,
} from "./ChristmasTheme";

const ABOUT_LINKS = [
  { title: "About Us", href: "/about-us/" },
  { title: "FAQ's", href: "/faqs/" },
  { title: "Blog", href: "/blog/" },
  { title: "Videos", href: "/videos/" },
  { title: "Insurance and Policy Claims", href: "/insurance-and-policy-claims/" },
];

const RESIDENTIAL_LINKS = [
  { title: "Storage Services", href: "/storage-services/" },
  { title: "Manpower Only", href: "/manpower-only/" },
  { title: "Appliances Moving", href: "/appliances-moving/" },
  { title: "Piano Moving", href: "/piano-moving/" },
  { title: "Seniors Moving", href: "/seniors-moving/" },
  { title: "Student Moving", href: "/student-moving/" },
  { title: "Packaging Materials", href: "/packaging-materials/" },
  { title: "Junk Removal", href: "/junk-removal/" },
  { title: "Antique & Art Moving", href: "/antique-and-art-moving/" },
  { title: "Furniture Transportation", href: "/furniture-transportation/" },
  { title: "Condo & Apartment Moving", href: "/condo-and-apartment-moving/" },
];

const BUSINESS_LINKS = [
  { title: "Commercial Moving", href: "/commercial-moving/" },
  { title: "Business Factory Move", href: "/business-factory-move/" },
  { title: "Office Relocations", href: "/office-relocations/" },
  { title: "Office Furniture Moving", href: "/office-furniture-moving/" },
  { title: "White Gloves Service for B2B", href: "/white-gloves-service-for-b2b/" },
  { title: "Transportation of Items", href: "/transportation-of-items/" },
  { title: "IT and Computer Equipment Moving", href: "/it-and-computer-equipment-moving/" },
  { title: "School Moving and Public Areas Moving", href: "/school-moving-and-public-areas-moving/" },
  { title: "Installation and Removal of Furniture", href: "/installation-and-removal-of-furniture/" },
];

const LONG_DISTANCE_LINKS = [
  { title: "Employee Relocation", href: "/employee-relocation/" },
  { title: "Cross Country Moving", href: "/cross-country-moving/" },
  { title: "Interprovincial Moving", href: "/interprovincial-moving/" },
  { title: "Long Distance Moving & Packing", href: "/long-distance-moving-and-packing/" },
];

function ResidentialIcon({ idx }: { idx: number }) {
  switch (idx) {
    case 0:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="21 8 21 21 3 21 3 8" />
          <rect x="1" y="3" width="22" height="5" />
          <line x1="10" y1="12" x2="14" y2="12" />
        </svg>
      );
    case 1:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 2:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="15" rx="2" ry="2" />
          <polyline points="17 2 12 7 7 2" />
        </svg>
      );
    case 3:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      );
    case 4:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      );
    case 5:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      );
    case 6:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
      );
    case 7:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <line x1="10" y1="11" x2="10" y2="17" />
          <line x1="14" y1="11" x2="14" y2="17" />
        </svg>
      );
    case 8:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
          <line x1="16" y1="8" x2="2" y2="22" />
          <line x1="17.5" y1="15" x2="9" y2="15" />
        </svg>
      );
    case 9:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="1" y="3" width="15" height="13" />
          <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
          <circle cx="5.5" cy="18.5" r="2.5" />
          <circle cx="18.5" cy="18.5" r="2.5" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      );
  }
}

function BusinessIcon({ idx }: { idx: number }) {
  switch (idx) {
    case 0:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      );
    case 1:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 18a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v2z" />
          <path d="M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5" />
          <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
        </svg>
      );
    case 2:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
          <line x1="9" y1="22" x2="9" y2="22.01" />
          <line x1="15" y1="22" x2="15" y2="22.01" />
          <line x1="9" y1="6" x2="9" y2="6.01" />
          <line x1="15" y1="6" x2="15" y2="6.01" />
          <line x1="9" y1="10" x2="9" y2="10.01" />
          <line x1="15" y1="10" x2="15" y2="10.01" />
          <line x1="9" y1="14" x2="9" y2="14.01" />
          <line x1="15" y1="14" x2="15" y2="14.01" />
        </svg>
      );
    case 3:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="7" />
          <rect x="14" y="3" width="7" height="7" />
          <rect x="14" y="14" width="7" height="7" />
          <rect x="3" y="14" width="7" height="7" />
        </svg>
      );
    case 4:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="7" />
          <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
        </svg>
      );
    case 5:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="22" y1="2" x2="11" y2="13" />
          <polygon points="22 2 15 22 11 13 2 9 22 2" />
        </svg>
      );
    case 6:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="4" width="16" height="16" rx="2" ry="2" />
          <rect x="9" y="9" width="6" height="6" />
          <line x1="9" y1="1" x2="9" y2="4" />
          <line x1="15" y1="1" x2="15" y2="4" />
          <line x1="9" y1="20" x2="9" y2="23" />
          <line x1="15" y1="20" x2="15" y2="23" />
        </svg>
      );
    case 7:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      );
  }
}

export function SiteHeader() {
  const { openQuoteModal } = useQuoteModal();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const toggleAccordion = (key: string) => {
    setOpenAccordion((prev) => (prev === key ? null : key));
  };

  return (
    <>
      <header className="site-header" id="siteHeader">
        <ChristmasHolidayRibbon />
        {/* Top Bar Header */}
        <div className="top-bar-header">
          <div className="site-container">
            <div className="top-bar-inner">
              <div className="top-bar-left">
                <div className="top-pill">
                  <span className="top-pill-dot"></span>
                  Calgary, AB &amp; Canada-Wide Moving
                </div>
                <div className="top-bar-message">
                  <span className="stars">★★★★★</span>
                  <span>
                    4.8/5 Rating (350+ Reviews) • Fully Licensed &amp; Cargo Insured
                  </span>
                </div>
              </div>

              <div className="top-bar-right">
                <div className="top-bar-contact-items">
                  <a href="tel:5878399052" className="top-contact-link">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                    <span className="label">Call us Anytime:</span>
                    <strong>587-839-9052</strong>
                  </a>

                  <a href="mailto:info@alldaymovers.ca" className="top-contact-link">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                    <span className="label">Email Us:</span>
                    <span>info@alldaymovers.ca</span>
                  </a>
                </div>

                <div className="top-social-links">
                  <a href="https://www.facebook.com/alldaymoverscalgary/" target="_blank" rel="noopener noreferrer" className="top-social-btn" aria-label="Facebook">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                    </svg>
                  </a>
                  <a href="https://www.instagram.com/alldaymoversinc/" target="_blank" rel="noopener noreferrer" className="top-social-btn" aria-label="Instagram">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                    </svg>
                  </a>
                  <a href="https://www.youtube.com/@alldaymoverscalgary" target="_blank" rel="noopener noreferrer" className="top-social-btn" aria-label="YouTube">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19.1c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33zM9.75 15.02l-.01-6.54 5.76 3.27-5.75 3.27z" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Middle Header */}
        <div className="middle-header">
          <div className="site-container">
            <div className="middle-header-inner">
              <div className="header-brand">
                <Link href="/" className="brand-link" aria-label="AllDay Movers Homepage">
                  <img
                    src="/assets/images/logo.png"
                    alt="AllDay Movers Calgary"
                    className="brand-logo-img"
                    width={881}
                    height={201}
                    decoding="async"
                    fetchPriority="high"
                  />
                </Link>
              </div>

              <div className="header-extra-details">
                <a href="tel:5878399052" className="info-card">
                  <div className="info-icon-wrapper">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </div>
                  <div className="info-card-text">
                    <span className="info-label">Call us Anytime</span>
                    <span className="info-value">587-839-9052</span>
                    <span className="info-subtext">24/7 Rapid Dispatch</span>
                  </div>
                </a>

                <a href="mailto:info@alldaymovers.ca" className="info-card">
                  <div className="info-icon-wrapper">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </div>
                  <div className="info-card-text">
                    <span className="info-label">Email Us</span>
                    <span className="info-value">info@alldaymovers.ca</span>
                    <span className="info-subtext">Quick Quote Inquiries</span>
                  </div>
                </a>

                <div className="info-card">
                  <div className="info-icon-wrapper">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </div>
                  <div className="info-card-text">
                    <span className="info-label">Operating Headquarters</span>
                    <a href="https://maps.app.goo.gl/76Tm3V9Th1KgNGXj6" target="_blank" rel="noopener noreferrer">
                      <span className="info-value">Calgary, Alberta</span>
                    </a>
                    <span className="info-subtext">Local &amp; Nationwide Transit</span>
                  </div>
                </div>
              </div>

              <div className="header-actions">
                <span className="xmas-quote-btn-wrap">
                  <ChristmasSantaHat />
                  <button
                    type="button"
                    className="btn-header-quote"
                    id="headerQuoteBtn"
                    onClick={openQuoteModal}
                  >
                    <span>GET A FREE QUOTE</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </button>
                </span>

                <button
                  type="button"
                  className="mobile-menu-trigger"
                  id="mobileMenuTrigger"
                  aria-label="Open Navigation Menu"
                  onClick={() => setDrawerOpen(true)}
                >
                  <span></span>
                  <span></span>
                  <span></span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Navigation Bar */}
        <nav className="main-navbar" aria-label="Main Navigation">
          <div className="site-container">
            <div className="navbar-inner">
              <ul className="nav-menu">
                <li className="nav-item">
                  <Link href="/about-us/" className="nav-link">
                    ABOUT US
                    <svg className="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </Link>
                  <div className="dropdown-menu">
                    {ABOUT_LINKS.map((item) => (
                      <Link key={item.href} href={item.href} className="dropdown-item">
                        <span className="dropdown-title">{item.title}</span>
                      </Link>
                    ))}
                  </div>
                </li>

                <li className="nav-item has-mega">
                  <Link href="/residential-moving/" className="nav-link">
                    RESIDENTIAL
                    <span className="nav-badge-pill">Popular</span>
                    <svg className="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </Link>
                  <div className="mega-menu-container">
                    <div className="mega-menu-header">
                      <div className="mega-header-title">
                        Residential Moving Solutions
                        <span className="mega-header-badge">11 Services</span>
                      </div>
                      <button
                        type="button"
                        onClick={openQuoteModal}
                        className="mega-header-link"
                        style={{ background: "none", border: "none", cursor: "pointer" }}
                      >
                        Get Home Moving Estimate &rarr;
                      </button>
                    </div>
                    <div className="mega-menu-grid">
                      {RESIDENTIAL_LINKS.map((item, idx) => (
                        <Link key={item.href} href={item.href} className="mega-item-link">
                          <div className="mega-item-icon">
                            <ResidentialIcon idx={idx} />
                          </div>
                          <div className="mega-item-content">
                            <div className="mega-item-title">{item.title}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                    <div className="mega-menu-footer-bar">
                      <div className="mega-footer-left">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        </svg>
                        <span>
                          Zero Hidden Costs •{" "}
                          <strong>100% Guaranteed Flat or Hourly Rates</strong>
                        </span>
                      </div>
                      <a href="tel:5878399052" className="mega-footer-btn">
                        Call 587-839-9052
                      </a>
                    </div>
                  </div>
                </li>

                <li className="nav-item has-mega">
                  <Link href="/commercial-moving/" className="nav-link">
                    BUSINESS
                    <span className="nav-badge-pill">B2B</span>
                    <svg className="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </Link>
                  <div className="mega-menu-container">
                    <div className="mega-menu-header">
                      <div className="mega-header-title">
                        Commercial &amp; Business Moving
                        <span className="mega-header-badge">9 Services</span>
                      </div>
                      <button
                        type="button"
                        onClick={openQuoteModal}
                        className="mega-header-link"
                        style={{ background: "none", border: "none", cursor: "pointer" }}
                      >
                        Request Commercial RFP &rarr;
                      </button>
                    </div>
                    <div className="mega-menu-grid">
                      {BUSINESS_LINKS.map((item, idx) => (
                        <Link key={item.href} href={item.href} className="mega-item-link">
                          <div className="mega-item-icon">
                            <BusinessIcon idx={idx} />
                          </div>
                          <div className="mega-item-content">
                            <div className="mega-item-title">{item.title}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                    <div className="mega-menu-footer-bar">
                      <div className="mega-footer-left">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10" />
                          <polyline points="12 6 12 12 16 14" />
                        </svg>
                        <span>
                          Weekend &amp; After-Hours Moving Available •{" "}
                          <strong>Minimum Downtime</strong>
                        </span>
                      </div>
                      <a href="mailto:info@alldaymovers.ca" className="mega-footer-btn">
                        Email B2B Desk
                      </a>
                    </div>
                  </div>
                </li>

                <li className="nav-item">
                  <Link href="/long-distance-moving-and-packing/" className="nav-link">
                    LONG DISTANCE
                    <span className="nav-badge-pill">Coast-to-Coast</span>
                    <svg className="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </Link>
                  <div className="dropdown-menu">
                    {LONG_DISTANCE_LINKS.map((item) => (
                      <Link key={item.href} href={item.href} className="dropdown-item">
                        <span className="dropdown-title">{item.title}</span>
                      </Link>
                    ))}
                  </div>
                </li>

                <li className="nav-item">
                  <Link href="/locations/" className="nav-link">
                    LOCATIONS
                  </Link>
                </li>

                <li className="nav-item">
                  <Link href="/contact-us/" className="nav-link">
                    CONTACT US
                  </Link>
                </li>
              </ul>

              <div className="navbar-right-tools">
                <a href="tel:5878399052" className="nav-call-banner">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <span>
                    Direct: <strong>587-839-9052</strong>
                  </span>
                </a>
              </div>
            </div>
          </div>
        </nav>
      </header>

      {/* Mobile Off-Canvas Drawer */}
      <div
        className={`mobile-drawer-overlay${drawerOpen ? " active" : ""}`}
        id="mobileDrawerOverlay"
        onClick={() => setDrawerOpen(false)}
      />

      <div
        className={`mobile-drawer${drawerOpen ? " active" : ""}`}
        id="mobileDrawer"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Drawer"
      >
        <div className="drawer-header">
          <div className="drawer-logo">
            <img
              src="/assets/images/logo.png"
              alt="AllDay Movers Calgary"
              width={881}
              height={201}
              loading="lazy"
              decoding="async"
            />
          </div>
          <button
            type="button"
            className="drawer-close-btn"
            id="drawerCloseBtn"
            aria-label="Close Navigation"
            onClick={() => setDrawerOpen(false)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="drawer-body">
          <ul className="mobile-nav-list">
            <li className={`mobile-nav-item has-sub${openAccordion === "about" ? " open" : ""}`}>
              <div className="mobile-nav-link-row" onClick={() => toggleAccordion("about")}>
                <span>ABOUT US</span>
                <svg className="mobile-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </div>
              <div className="mobile-submenu">
                {ABOUT_LINKS.map((item) => (
                  <Link key={item.href} href={item.href} className="mobile-sub-link" onClick={() => setDrawerOpen(false)}>
                    • {item.title}
                  </Link>
                ))}
              </div>
            </li>

            <li className={`mobile-nav-item has-sub${openAccordion === "residential" ? " open" : ""}`}>
              <div className="mobile-nav-link-row" onClick={() => toggleAccordion("residential")}>
                <span>RESIDENTIAL</span>
                <svg className="mobile-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </div>
              <div className="mobile-submenu">
                {RESIDENTIAL_LINKS.map((item) => (
                  <Link key={item.href} href={item.href} className="mobile-sub-link" onClick={() => setDrawerOpen(false)}>
                    • {item.title}
                  </Link>
                ))}
              </div>
            </li>

            <li className={`mobile-nav-item has-sub${openAccordion === "business" ? " open" : ""}`}>
              <div className="mobile-nav-link-row" onClick={() => toggleAccordion("business")}>
                <span>BUSINESS</span>
                <svg className="mobile-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </div>
              <div className="mobile-submenu">
                {BUSINESS_LINKS.map((item) => (
                  <Link key={item.href} href={item.href} className="mobile-sub-link" onClick={() => setDrawerOpen(false)}>
                    • {item.title}
                  </Link>
                ))}
              </div>
            </li>

            <li className={`mobile-nav-item has-sub${openAccordion === "longdistance" ? " open" : ""}`}>
              <div className="mobile-nav-link-row" onClick={() => toggleAccordion("longdistance")}>
                <span>LONG DISTANCE</span>
                <svg className="mobile-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </div>
              <div className="mobile-submenu">
                {LONG_DISTANCE_LINKS.map((item) => (
                  <Link key={item.href} href={item.href} className="mobile-sub-link" onClick={() => setDrawerOpen(false)}>
                    • {item.title}
                  </Link>
                ))}
              </div>
            </li>

            <li className="mobile-nav-item">
              <Link href="/locations/" className="mobile-nav-link-row" onClick={() => setDrawerOpen(false)}>
                <span>LOCATIONS</span>
              </Link>
            </li>

            <li className="mobile-nav-item">
              <Link href="/contact-us/" className="mobile-nav-link-row" onClick={() => setDrawerOpen(false)}>
                <span>CONTACT US</span>
              </Link>
            </li>
          </ul>
        </div>

        <div className="mobile-drawer-contact">
          <a href="tel:5878399052" className="drawer-call-btn">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            <span>Call 587-839-9052</span>
          </a>

          <button
            type="button"
            className="drawer-quote-btn"
            onClick={() => {
              setDrawerOpen(false);
              openQuoteModal();
            }}
          >
            <span>Request Free Quote</span>
          </button>

          <div className="drawer-socials">
            <a href="https://www.facebook.com/alldaymoverscalgary/" target="_blank" rel="noopener noreferrer" className="drawer-social-btn" aria-label="Facebook">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
              </svg>
            </a>
            <a href="https://www.instagram.com/alldaymoversinc/" target="_blank" rel="noopener noreferrer" className="drawer-social-btn" aria-label="Instagram">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
            </a>
            <a href="https://www.youtube.com/@alldaymoverscalgary" target="_blank" rel="noopener noreferrer" className="drawer-social-btn" aria-label="YouTube">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19.1c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33zM9.75 15.02l-.01-6.54 5.76 3.27-5.75 3.27z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
