"use client";

import React from "react";
import Link from "next/link";
import { useQuoteModal } from "./QuoteModalContext";
import { ChristmasTreeIcon } from "./ChristmasTheme";

export function SiteFooter() {
  const { openQuoteModal } = useQuoteModal();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFooterNavClick = (e: React.MouseEvent<HTMLElement>) => {
    const anchor = (e.target as HTMLElement | null)?.closest("a");
    if (!anchor) return;
    const href = anchor.getAttribute("href");
    if (href && href.startsWith("/") && !href.startsWith("//")) {
      if (anchor.pathname === window.location.pathname) {
        window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
      }
    }
  };

  return (
    <footer className="site-footer" id="siteFooter">
      {/* Pre-Footer Action Banner */}
      <div className="pre-footer-banner">
        <div className="site-container">
          <div className="pre-footer-inner">
            <div className="pre-footer-content">
              <div className="xmas-footer-holiday-tag">
                <ChristmasTreeIcon className="xmas-footer-tree-icon" />
                <span>Season&apos;s Greetings • Holiday Moving Dispatch</span>
              </div>
              <h3>
                Ready for a Smooth, <span className="gold">Stress-Free Move?</span>
              </h3>
              <p>
                Speak with our Calgary moving specialists today. Transparent pricing,
                professional packing, and on-time arrival guaranteed.
              </p>
            </div>
            <div className="pre-footer-actions">
              <a href="tel:5878399052" className="btn-footer-call">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <span>Call 587-839-9052</span>
              </a>
              <button
                type="button"
                className="btn-primary"
                onClick={openQuoteModal}
              >
                <span>Request Free Estimate</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Google Map Strip */}
      <div className="footer-map-strip" id="footerMapSection">
        <div className="site-container">
          <div className="footer-map-frame">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d320545.65502907697!2d-113.954956!3d51.122058!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x5371639f61ab0943%3A0x61bb20a71bc8d627!2sAll%20Day%20Movers%20Inc%20-%20Best%20Packers%20%26%20Movers%20in%20Calgary%2C%20Local%20Movers%2C%20Commercial%20Movers%2C%20House%20Movers!5e0!3m2!1sen!2sus!4v1790401591320!5m2!1sen!2sus"
              width="100%"
              height="260"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              title="All Day Movers Calgary Google Map"
            />
          </div>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="main-footer-body" onClick={handleFooterNavClick}>
        <div className="site-container">
          <div className="footer-grid">
            <div className="footer-col-brand">
              <div className="footer-logo-box">
                <Link href="/" className="footer-logo-link" aria-label="AllDay Movers Homepage">
                  <img
                    src="/assets/images/logo.png"
                    alt="AllDay Movers Calgary"
                    className="footer-logo-img"
                    width={881}
                    height={201}
                    loading="lazy"
                    decoding="async"
                  />
                </Link>
              </div>
              <p className="footer-about-text">
                Calgary’s leading licensed and insured moving company. Delivering
                precision residential, commercial, and nationwide cross-country
                relocation services with white-glove care.
              </p>
              <div className="footer-badges">
                <span className="footer-badge-tag">Licensed &amp; Insured</span>
                <span className="footer-badge-tag">WCB Alberta</span>
                <span className="footer-badge-tag">4.9★ Google Rated</span>
                <span className="footer-badge-tag">BBB Accredited</span>
              </div>
              <div className="footer-social-row">
                <a href="https://www.facebook.com/alldaymoverscalgary/" target="_blank" rel="noopener noreferrer" className="footer-social-link" aria-label="Facebook">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                  </svg>
                </a>
                <a href="https://www.instagram.com/alldaymoversinc/" target="_blank" rel="noopener noreferrer" className="footer-social-link" aria-label="Instagram">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </a>
                <a href="https://www.youtube.com/@alldaymoverscalgary" target="_blank" rel="noopener noreferrer" className="footer-social-link" aria-label="YouTube">
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19.1c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33zM9.75 15.02l-.01-6.54 5.76 3.27-5.75 3.27z" />
                  </svg>
                </a>
              </div>
            </div>

            <div className="footer-col-nav">
              <h4 className="footer-col-title">Residential</h4>
              <ul className="footer-links-list">
                <li><Link href="/condo-and-apartment-moving/">Condo &amp; Apartment Moving</Link></li>
                <li><Link href="/appliances-moving/">Appliances Moving</Link></li>
                <li><Link href="/piano-moving/">Piano Moving</Link></li>
                <li><Link href="/seniors-moving/">Seniors Moving</Link></li>
                <li><Link href="/student-moving/">Student Moving</Link></li>
                <li><Link href="/packaging-materials/">Packaging Materials</Link></li>
                <li><Link href="/storage-services/">Storage Services</Link></li>
                <li><Link href="/junk-removal/">Junk Removal</Link></li>
                <li><Link href="/antique-and-art-moving/">Antique &amp; Art Moving</Link></li>
                <li><Link href="/furniture-transportation/">Furniture Transportation</Link></li>
                <li><Link href="/manpower-only/">Manpower Only</Link></li>
              </ul>
            </div>

            <div className="footer-col-nav">
              <h4 className="footer-col-title">Business &amp; B2B</h4>
              <ul className="footer-links-list">
                <li><Link href="/commercial-moving/">Commercial Moving</Link></li>
                <li><Link href="/office-relocations/">Office Relocations</Link></li>
                <li><Link href="/business-factory-move/">Business Factory Move</Link></li>
                <li><Link href="/office-furniture-moving/">Office Furniture Moving</Link></li>
                <li><Link href="/white-gloves-service-for-b2b/">White Gloves Service for B2B</Link></li>
                <li><Link href="/transportation-of-items/">Transportation of Items</Link></li>
                <li><Link href="/it-and-computer-equipment-moving/">IT &amp; Computer Moving</Link></li>
                <li><Link href="/school-moving-and-public-areas-moving/">School &amp; Public Moving</Link></li>
                <li><Link href="/installation-and-removal-of-furniture/">Furniture Installation &amp; Removal</Link></li>
              </ul>
            </div>

            <div className="footer-col-nav">
              <h4 className="footer-col-title">Company &amp; Routes</h4>
              <ul className="footer-links-list">
                <li><Link href="/cross-country-moving/">Cross Country Moving</Link></li>
                <li><Link href="/interprovincial-moving/">Interprovincial Moving</Link></li>
                <li><Link href="/employee-relocation/">Employee Relocation</Link></li>
                <li><Link href="/long-distance-moving-and-packing/">Long Distance Moving &amp; Packing</Link></li>
                <li><Link href="/locations/">Locations &amp; Service Areas</Link></li>
                <li><Link href="/about-us/">About Us</Link></li>
                <li><Link href="/faqs/">FAQ&apos;s</Link></li>
                <li><Link href="/blog/">Blog</Link></li>
                <li><Link href="/videos/">Videos</Link></li>
                <li><Link href="/insurance-and-policy-claims/">Insurance &amp; Policy Claims</Link></li>
              </ul>
            </div>

            <div className="footer-col-contact">
              <h4 className="footer-col-title">Dispatch &amp; HQ</h4>
              <div className="footer-contact-items">
                <div className="footer-contact-item">
                  <div className="footer-contact-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </div>
                  <div>
                    <div className="footer-contact-info-label">Call Us Anytime</div>
                    <div className="footer-contact-info-val">
                      <a href="tel:5878399052">587-839-9052</a>
                    </div>
                  </div>
                </div>

                <div className="footer-contact-item">
                  <div className="footer-contact-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </div>
                  <div>
                    <div className="footer-contact-info-label">Email Support</div>
                    <div className="footer-contact-info-val">
                      <a href="mailto:info@alldaymovers.ca">info@alldaymovers.ca</a>
                    </div>
                  </div>
                </div>

                <div className="footer-contact-item">
                  <div className="footer-contact-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                  </div>
                  <div>
                    <div className="footer-contact-info-label">Main Office</div>
                    <div className="footer-contact-info-val">
                      <a href="https://maps.app.goo.gl/76Tm3V9Th1KgNGXj6" target="_blank" rel="noopener noreferrer">
                        1207 Martindale Blvd NE, Calgary, AB T3J 3Z9
                      </a>
                    </div>
                  </div>
                </div>

                <div className="footer-contact-item">
                  <div className="footer-contact-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </div>
                  <div>
                    <div className="footer-contact-info-label">Working Hours</div>
                    <div className="footer-contact-info-val">24 Hours</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Bottom Bar */}
      <div className="footer-bottom-bar">
        <div className="site-container">
          <div className="footer-bottom-inner">
            <div className="copyright-text">
              &copy; 2026 <strong>AllDay Movers</strong>. All rights reserved.
              Registered &amp; Insured in Alberta, Canada.
            </div>
            <div className="footer-bottom-links">
              <span className="footer-credit-text">
                Designed &amp; Developed by{" "}
                <a
                  href="https://flymediatech.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "#D4A017", fontWeight: 600 }}
                >
                  Flymedia Technology
                </a>
              </span>
              <button
                type="button"
                className="btn-back-to-top"
                id="backToTopBtn"
                aria-label="Back to Top"
                onClick={scrollToTop}
              >
                <span>Back to Top</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="18 15 12 9 6 15" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
