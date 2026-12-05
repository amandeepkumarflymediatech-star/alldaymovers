"use client";

import React from "react";
import { useQuoteModal } from "./QuoteModalContext";

export function OpenQuoteButton({
  className = "btn-primary",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const { openQuoteModal } = useQuoteModal();

  return (
    <button type="button" className={className} onClick={openQuoteModal}>
      {children}
    </button>
  );
}
