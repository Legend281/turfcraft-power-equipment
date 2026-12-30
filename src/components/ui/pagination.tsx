"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function usePagination<T>(
  items: readonly T[],
  initialPageSize = 24
) {
  const [page, setPageState] = React.useState(1);
  const [pageSize, setPageSizeState] = React.useState(initialPageSize);

  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);

  React.useEffect(() => {
    if (page > totalPages) {
      setPageState(totalPages);
    }
  }, [page, totalPages]);

  const setPage = React.useCallback(
    (next: number) => {
      setPageState(Math.min(Math.max(1, next), totalPages));
    },
    [totalPages]
  );

  const setPageSize = React.useCallback((nextSize: number) => {
    setPageSizeState(nextSize);
    setPageState(1);
  }, []);

  const resetPage = React.useCallback(() => {
    setPageState(1);
  }, []);

  const startIndex = (safePage - 1) * pageSize;
  const paginatedItems = React.useMemo(
    () => items.slice(startIndex, startIndex + pageSize),
    [items, startIndex, pageSize]
  );

  return {
    page: safePage,
    setPage,
    pageSize,
    setPageSize,
    resetPage,
    totalItems,
    totalPages,
    paginatedItems,
    startItem: totalItems === 0 ? 0 : startIndex + 1,
    endItem: Math.min(totalItems, startIndex + pageSize),
  };
}

function buildPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) pages.push("ellipsis");
  for (let p = left; p <= right; p++) {
    pages.push(p);
  }
  if (right < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
  scrollTargetRef?: React.RefObject<HTMLElement | null>;
  className?: string;
  alwaysShow?: boolean;
}

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [12, 24, 48],
  itemLabel = "items",
  scrollTargetRef,
  className = "",
  alwaysShow = false,
}: PaginationBarProps) {
  if (totalItems === 0) return null;
  if (!alwaysShow && totalPages <= 1 && !onPageSizeChange) return null;
  if (!alwaysShow && totalPages <= 1 && totalItems <= (pageSizeOptions[0] ?? pageSize)) {
    return null;
  }

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, page * pageSize);
  const pageNumbers = buildPageNumbers(page, totalPages);

  function goTo(next: number) {
    if (next < 1 || next > totalPages || next === page) return;
    onPageChange(next);
    if (scrollTargetRef?.current) {
      scrollTargetRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } else if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className="flex flex-wrap items-center gap-3 text-[12.5px] font-body text-on-surface-variant">
        <span>
          Showing{" "}
          <strong className="font-mono font-semibold text-on-surface tabular-nums">
            {startItem}–{endItem}
          </strong>{" "}
          of{" "}
          <strong className="font-mono font-semibold text-on-surface tabular-nums">
            {totalItems}
          </strong>{" "}
          {itemLabel}
        </span>

        {onPageSizeChange && pageSizeOptions.length > 1 && (
          <label className="inline-flex items-center gap-1.5 border-l border-outline-variant pl-3">
            <span>Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Items per page"
              className="rounded border border-outline-variant bg-surface-container-low px-2 py-1 font-mono text-[12px] text-on-surface focus:border-primary focus:outline-none"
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
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => goTo(page - 1)}
            aria-label="Previous page"
            className="inline-flex items-center gap-1 rounded border border-outline-variant bg-surface px-2.5 py-1.5 font-label text-[12px] text-on-surface transition-colors hover:border-primary hover:text-primary disabled:opacity-40 disabled:hover:border-outline-variant disabled:hover:text-on-surface"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Prev</span>
          </button>

          {pageNumbers.map((item, idx) =>
            item === "ellipsis" ? (
              <span
                key={`e-${idx}`}
                className="px-1.5 font-mono text-[12px] text-on-surface-variant"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => goTo(item)}
                aria-current={item === page ? "page" : undefined}
                className={`min-w-[32px] rounded px-2.5 py-1.5 font-mono text-[12px] font-semibold tabular-nums transition-colors ${
                  item === page
                    ? "bg-primary text-on-primary shadow-xs"
                    : "border border-outline-variant bg-surface text-on-surface hover:border-primary hover:text-primary"
                }`}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => goTo(page + 1)}
            aria-label="Next page"
            className="inline-flex items-center gap-1 rounded border border-outline-variant bg-surface px-2.5 py-1.5 font-label text-[12px] text-on-surface transition-colors hover:border-primary hover:text-primary disabled:opacity-40 disabled:hover:border-outline-variant disabled:hover:text-on-surface"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </nav>
  );
}
