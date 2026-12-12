"use client";

import React, { useState } from "react";
import type { FaqDisplaySettings, FaqItem } from "@/lib/faqs-db";

export function DynamicFaqSection({
  faqs,
  settings,
}: {
  faqs: FaqItem[];
  settings: FaqDisplaySettings;
}) {
  const [activeId, setActiveId] = useState<number | null>(faqs[0]?.id ?? null);

  if (!faqs || faqs.length === 0) return null;

  const mid = Math.ceil(faqs.length / 2);
  const col1 = faqs.slice(0, mid);
  const col2 = faqs.slice(mid);

  const renderCol = (items: FaqItem[]) =>
    items.map((faq) => {
      const isOpen = activeId === faq.id;
      return (
        <div
          key={faq.id}
          className={`faq-item${isOpen ? " active" : ""}`}
        >
          <button
            type="button"
            className="faq-question-btn"
            onClick={() => setActiveId(isOpen ? null : faq.id)}
          >
            <h3>{faq.question}</h3>
            <span className="faq-indicator">+</span>
          </button>
          <div className="faq-answer-content">{faq.answer}</div>
        </div>
      );
    });

  return (
    <section className="faqs-section" id="faqs" data-adm-dynamic-faq="true">
      <div className="site-container">
        <div className="section-head">
          <div className="section-subtitle">{settings.sectionSubtitle}</div>
          <h2 className="section-title">{settings.sectionTitle}</h2>
          <p className="section-desc">{settings.sectionDescription}</p>
        </div>

        <div className="faqs-two-cols-grid">
          <div className="faq-column">{renderCol(col1)}</div>
          <div className="faq-column">{renderCol(col2)}</div>
        </div>
      </div>
    </section>
  );
}
