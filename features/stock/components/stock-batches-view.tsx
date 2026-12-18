"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  CalendarDays,
  ChevronDown,
  Eye,
  Layers3,
  Pencil,
  Plus,
  Search,
  X,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SearchPickerModal } from "@/components/ui/search-picker-modal";
import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";

import {
  getStockBatches,
  searchStockItemsForFilter,
} from "../stock.api";
import { useStockPermissions } from "../stock.permissions";
import type {
  StockBatch,
  StockItem,
} from "../stock.types";
import {
  STOCK_BASE_UNIT_LABELS,
  STOCK_CATEGORY_LABELS,
  STOCK_SECTION_THEMES,
  formatStockCurrency,
  formatStockDate,
  formatStockNumber,
  getBatchExpiryMeta,
  getExpiryBadgeClasses,
  getStockBatchItem,
} from "../stock.utils";

const PAGE_LIMIT = 10;
const THEME = STOCK_SECTION_THEMES.batches;

export function StockBatchesView() {
  const { canViewBatches, canCreateBatch, canEditBatch } =
    useStockPermissions();

  const [batches, setBatches] = useState<StockBatch[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBatches, setTotalBatches] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [itemFilter, setItemFilter] = useState("all");
  const [selectedItem, setSelectedItem] = useState<StockItem | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const loadBatches = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getStockBatches({
        page,
        limit: PAGE_LIMIT,
        search: search.trim() || undefined,
        stockItemId: itemFilter !== "all" ? itemFilter : undefined,
      });

      setBatches(result.stockBatches);
      setTotalPages(result.pagination.totalPages || 1);
      setTotalBatches(result.pagination.totalItems);
      setError(null);
    } catch (reason) {
      setBatches([]);
      setError(
        isForbiddenError(reason)
          ? "Your role does not include access to view stock batches."
          : getApiErrorMessage(reason),
      );
    } finally {
      setLoading(false);
    }
  }, [itemFilter, page, search]);

  useEffect(() => {
    if (!canViewBatches) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data on filter/page changes.
    void loadBatches();
  }, [canViewBatches, loadBatches]);

  const hasFilters = search.trim().length > 0 || itemFilter !== "all";

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput);
  }

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setItemFilter("all");
    setSelectedItem(null);
    setPage(1);
  }

  if (!canViewBatches) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Inventory"
          title="Stock batches"
          description="Browse every batch received across stock items."
        />
        <AccessDeniedCard
          title="Stock batches are not enabled for your role"
          description="Your role does not include the component permission required to view stock batches."
          backHref="/stock"
          backLabel="Back to stock items"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inventory"
        title="Stock batches"
        description="Every batch across stock items, ordered by earliest expiry first."
        actions={
          canCreateBatch ? (
            <Link
              href={"/stock/batches/new" as Route}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition",
                THEME.primaryButton,
              )}
            >
              <Plus className="size-4" />
              Add batch
            </Link>
          ) : null
        }
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">{error}</div>
        </div>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by batch number or manufacturer"
              className={cn(
                "h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4",
                THEME.fieldFocus,
              )}
            />
          </form>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className={cn(
                "inline-flex h-11 min-w-0 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white pl-3.5 pr-3 text-sm text-slate-700 shadow-sm outline-none transition hover:border-emerald-200 focus:ring-4 sm:min-w-[240px]",
                THEME.fieldFocus,
              )}
              aria-label="Filter by stock item"
            >
              <span className="truncate">
                {selectedItem
                  ? `${selectedItem.itemName} (${selectedItem.itemCode})`
                  : "All stock items"}
              </span>
              <ChevronDown className="size-4 shrink-0 text-slate-400" />
            </button>
            {selectedItem ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedItem(null);
                  setItemFilter("all");
                  setPage(1);
                }}
                className={cn(
                  "rounded-lg p-2 text-slate-500 transition",
                  THEME.iconActionHover,
                )}
                aria-label="Clear stock item filter"
                title="Clear stock item filter"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>
        </div>

        {loading && batches.length === 0 ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-16 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : batches.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Layers3 className="size-6" />}
              title={
                hasFilters
                  ? "No batches match these filters"
                  : "No stock batches yet"
              }
              description={
                hasFilters
                  ? "Try a different batch number, manufacturer, or stock item."
                  : "Open a stock item and add its first batch, or add a batch here by selecting an item."
              }
              action={
                hasFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition",
                      THEME.secondaryHover,
                    )}
                  >
                    Clear filters
                  </button>
                ) : canCreateBatch ? (
                  <Link
                    href={"/stock/batches/new" as Route}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition",
                      THEME.primaryButton,
                    )}
                  >
                    <Plus className="size-4" />
                    Add batch
                  </Link>
                ) : null
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  <th className="px-5 py-3">Batch</th>
                  <th className="px-5 py-3">Stock item</th>
                  <th className="px-5 py-3">Manufacturer</th>
                  <th className="px-5 py-3">Expiry</th>
                  <th className="px-5 py-3">Available</th>
                  <th className="px-5 py-3">Prices</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((batch) => {
                  const item = getStockBatchItem(batch);
                  const expiry = getBatchExpiryMeta(batch.expiryDate);
                  const baseUnitLabel = item
                    ? STOCK_BASE_UNIT_LABELS[item.baseUnit]
                    : "units";

                  return (
                    <tr
                      key={batch._id}
                      className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60"
                    >
                      <td className="px-5 py-4">
                        <Link
                          href={`/stock/batches/${batch._id}` as Route}
                          className={cn(
                            "text-sm font-semibold text-slate-900 transition-colors",
                            THEME.linkHover,
                          )}
                        >
                          {batch.batchNumber}
                        </Link>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {batch.receivedPackCount} ×{" "}
                          {batch.packUnit.toLowerCase()} ({batch.unitsPerPack}{" "}
                          {baseUnitLabel}/pack)
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        {item ? (
                          <Link
                            href={`/stock/${item._id}` as Route}
                            className={cn(
                              "block text-sm font-medium text-slate-900 transition-colors",
                              THEME.linkHover,
                            )}
                          >
                            {item.itemName}
                          </Link>
                        ) : (
                          <span className="text-sm text-slate-500">
                            Unknown item
                          </span>
                        )}
                        {item ? (
                          <span className="mt-0.5 inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                            {item.itemCode}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-5 py-4 text-sm text-slate-600">
                        {batch.manufacturer}
                      </td>
                      <td className="px-5 py-4">
                        <p className="flex items-center gap-1.5 text-sm font-medium text-slate-800">
                          <CalendarDays className="size-3.5 text-slate-400" />
                          {formatStockDate(batch.expiryDate)}
                        </p>
                        <span
                          className={cn(
                            "mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1",
                            getExpiryBadgeClasses(expiry.tone),
                          )}
                        >
                          {expiry.label}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-900">
                          {formatStockNumber(batch.quantityAvailable)}{" "}
                          <span className="text-xs font-normal text-slate-400">
                            {baseUnitLabel}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          of {formatStockNumber(batch.quantityPurchased)}{" "}
                          purchased
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-slate-700">
                          {formatStockCurrency(batch.purchasePrice)}{" "}
                          <span className="text-xs text-slate-400">
                            purchase
                          </span>
                        </p>
                        <p className="mt-0.5 text-sm font-medium text-slate-900">
                          {formatStockCurrency(batch.sellingPrice)}{" "}
                          <span className="text-xs font-normal text-slate-400">
                            selling
                          </span>
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/stock/batches/${batch._id}` as Route}
                            className={cn(
                              "rounded-lg p-2 text-slate-500 transition",
                              THEME.iconActionHover,
                            )}
                            aria-label={`View batch ${batch.batchNumber}`}
                            title="View batch"
                          >
                            <Eye className="size-4" />
                          </Link>
                          {canEditBatch ? (
                            <Link
                              href={`/stock/batches/${batch._id}/edit` as Route}
                              className={cn(
                                "rounded-lg p-2 text-slate-500 transition",
                                THEME.iconActionHover,
                              )}
                              aria-label={`Edit batch ${batch.batchNumber}`}
                              title="Edit batch"
                            >
                              <Pencil className="size-4" />
                            </Link>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {batches.length > 0 ? (
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Showing page {page} of {totalPages} ({totalBatches} result
              {totalBatches === 1 ? "" : "s"})
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1 || loading}
                className={cn(
                  "inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition disabled:cursor-not-allowed disabled:opacity-50",
                  THEME.secondaryHover,
                )}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                disabled={page >= totalPages || loading}
                className={cn(
                  "inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition disabled:cursor-not-allowed disabled:opacity-50",
                  THEME.secondaryHover,
                )}
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {pickerOpen ? (
        <SearchPickerModal<StockItem>
          title="Filter by stock item"
          description="Search for the stock item whose batches you want to review."
          ariaLabel="Filter batches by stock item"
          searchLabel="Stock item"
          placeholder="Search by item name or item code"
          loadingLabel="Searching stock items..."
          emptyHint="Type at least 3 characters to search stock items."
          noResultsLabel="No stock items found for"
          search={searchStockItemsForFilter}
          onClose={() => setPickerOpen(false)}
          onSelect={(item) => {
            setSelectedItem(item);
            setItemFilter(item._id);
            setPage(1);
            setPickerOpen(false);
          }}
          renderItem={(item) => (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">
                {item.itemName}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-slate-600">
                  {item.itemCode}
                </span>
                <span>{STOCK_CATEGORY_LABELS[item.itemCategory]}</span>
                {!item.isActive ? (
                  <span className="font-semibold text-rose-600">Inactive</span>
                ) : null}
              </div>
            </div>
          )}
        />
      ) : null}
    </div>
  );
}
