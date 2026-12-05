"use client";

import React from "react";

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(currentPage, 1), totalPages);
  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  const getPageNumbers = (): Array<number | "ellipsis"> => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: Array<number | "ellipsis"> = [1];
    const left = Math.max(2, safePage - 1);
    const right = Math.min(totalPages - 1, safePage + 1);

    if (left > 2) pages.push("ellipsis");
    for (let p = left; p <= right; p++) pages.push(p);
    if (right < totalPages - 1) pages.push("ellipsis");
    pages.push(totalPages);
    return pages;
  };

  return (
    <div className="adm-pagination">
      <div className="adm-pagination-info">
        Showing <strong>{startItem}</strong>–<strong>{endItem}</strong> of{" "}
        <strong>{totalItems}</strong>
        {onPageSizeChange && (
          <label className="adm-pagesize-label">
            <span>Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Items per page"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {totalPages > 1 && (
        <div className="adm-pagination-controls" role="navigation" aria-label="Pagination">
          <button
            type="button"
            className="adm-page-btn"
            onClick={() => onPageChange(safePage - 1)}
            disabled={safePage <= 1}
          >
            &larr; Prev
          </button>

          {getPageNumbers().map((item, idx) =>
            item === "ellipsis" ? (
              <span key={`e-${idx}`} className="adm-page-ellipsis">
                &hellip;
              </span>
            ) : (
              <button
                key={item}
                type="button"
                className={`adm-page-btn${item === safePage ? " active" : ""}`}
                onClick={() => onPageChange(item)}
                aria-current={item === safePage ? "page" : undefined}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            className="adm-page-btn"
            onClick={() => onPageChange(safePage + 1)}
            disabled={safePage >= totalPages}
          >
            Next &rarr;
          </button>
        </div>
      )}
    </div>
  );
}
