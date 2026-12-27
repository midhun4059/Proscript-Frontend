"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  Boxes,
  ChevronDown,
  Eye,
  Package,
  PackageCheck,
  PackageX,
  Pencil,
  Plus,
  Power,
  Search,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";

import {
  getStockItems,
  getStockOverview,
  updateStockItemStatus,
} from "../stock.api";
import { useStockPermissions } from "../stock.permissions";
import type {
  StockItem,
  StockItemCategory,
  StockOverview,
} from "../stock.types";
import {
  STOCK_BASE_UNIT_LABELS,
  STOCK_CATEGORY_LABELS,
  STOCK_ITEM_FORM_LABELS,
  STOCK_SECTION_THEMES,
  formatStockNumber,
  getStockCategoryClasses,
} from "../stock.utils";
import { STOCK_ITEM_CATEGORY_OPTIONS } from "../stock.validation";

type StatusFilter = "all" | "active" | "inactive";

const PAGE_LIMIT = 10;
const THEME = STOCK_SECTION_THEMES.items;

export function StockItemsView() {
  const {
    canViewCards,
    canViewItems,
    canViewItem,
    canCreateItem,
    canEditItem,
    canManageItemStatus,
  } = useStockPermissions();

  const [items, setItems] = useState<StockItem[]>([]);
  const [overview, setOverview] = useState<StockOverview | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | StockItemCategory>(
    "all",
  );
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [statusTarget, setStatusTarget] = useState<StockItem | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getStockItems({
        page,
        limit: PAGE_LIMIT,
        search: search.trim() || undefined,
        itemCategory:
          categoryFilter !== "all" ? categoryFilter : undefined,
        isActive:
          statusFilter === "all" ? undefined : statusFilter === "active",
      });

      setItems(result.stockItems);
      setTotalPages(result.pagination.totalPages || 1);
      setTotalItems(result.pagination.totalItems);
      setError(null);
    } catch (reason) {
      setItems([]);
      setError(
        isForbiddenError(reason)
          ? "Your role does not include access to view stock items."
          : getApiErrorMessage(reason),
      );
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, page, search, statusFilter]);

  const loadOverview = useCallback(async () => {
    if (!canViewCards) return;

    try {
      setOverview(await getStockOverview());
    } catch {
      setOverview(null);
    }
  }, [canViewCards]);

  useEffect(() => {
    if (!canViewItems) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data on filter/page changes.
    void loadItems();
  }, [canViewItems, loadItems]);

  useEffect(() => {
    if (!canViewItems) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads stock totals when the page opens.
    void loadOverview();
  }, [canViewItems, loadOverview]);

  const hasFilters =
    search.trim().length > 0 ||
    categoryFilter !== "all" ||
    statusFilter !== "all";
  const showActions = canViewItem || canEditItem || canManageItemStatus;

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput);
  }

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setCategoryFilter("all");
    setStatusFilter("all");
    setPage(1);
  }

  async function handleStatusChange() {
    if (!statusTarget) return;

    setStatusSaving(true);
    try {
      await updateStockItemStatus(statusTarget._id, !statusTarget.isActive);
      setStatusTarget(null);
      await Promise.all([loadItems(), loadOverview()]);
    } catch {
      // The API client surfaces the backend message as a toast.
    } finally {
      setStatusSaving(false);
    }
  }

  if (!canViewItems) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Inventory"
          title="Stock management"
          description="Manage stock items and their monthly batches."
        />
        <AccessDeniedCard
          title="Stock items are not enabled for your role"
          description="Your role does not include the component permission required to view stock items."
          backHref="/dashboard"
          backLabel="Back to dashboard"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inventory"
        title="Stock management"
        description="Create stock items once, then add each batch received against the item."
        actions={
          canCreateItem ? (
            <Link
              href={"/stock/new" as Route}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition",
                THEME.primaryButton,
              )}
            >
              <Plus className="size-4" />
              Add stock item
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

      {canViewCards && overview ? (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Total items
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">
                  {overview.totalItems}
                </p>
              </div>
              <span className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <Package className="size-5" />
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Active items
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">
                  {overview.activeItems}
                </p>
              </div>
              <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                <PackageCheck className="size-5" />
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Inactive items
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">
                  {overview.inactiveItems}
                </p>
              </div>
              <span className="rounded-xl bg-slate-100 p-3 text-slate-500">
                <PackageX className="size-5" />
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Batches recorded
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">
                  {overview.totalBatches}
                </p>
              </div>
              <span className="rounded-xl bg-sky-50 p-3 text-sky-700">
                <Boxes className="size-5" />
              </span>
            </div>
          </div>
        </section>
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
              placeholder="Search by item name or item code"
              className={cn(
                "h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4",
                THEME.fieldFocus,
              )}
            />
          </form>

          <div className="relative">
            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value as "all" | StockItemCategory);
                setPage(1);
              }}
              className={cn(
                "h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-700 shadow-sm outline-none transition focus:ring-4 sm:w-auto",
                THEME.fieldFocus,
              )}
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {STOCK_ITEM_CATEGORY_OPTIONS.map((category) => (
                <option key={category} value={category}>
                  {STOCK_CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            />
          </div>

          <div className="relative">
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as StatusFilter);
                setPage(1);
              }}
              className={cn(
                "h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-700 shadow-sm outline-none transition focus:ring-4 sm:w-auto",
                THEME.fieldFocus,
              )}
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            />
          </div>
        </div>

        {loading && items.length === 0 ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-16 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<Package className="size-6" />}
              title={
                hasFilters
                  ? "No stock items match these filters"
                  : "No stock items yet"
              }
              description={
                hasFilters
                  ? "Try a different search, category, or status."
                  : "Create the first stock item, then add its monthly batches."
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
                ) : canCreateItem ? (
                  <Link
                    href={"/stock/new" as Route}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition",
                      THEME.primaryButton,
                    )}
                  >
                    <Plus className="size-4" />
                    Add stock item
                  </Link>
                ) : null
              }
            />
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full min-w-[840px] text-left">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                  <th className="px-3 py-3 sm:pl-5">Item</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Base unit</th>
                  <th className="px-3 py-3">Available stock</th>
                  <th className="px-3 py-3">Reorder level</th>
                  <th className="px-3 py-3">Status</th>
                  {showActions ? (
                    <th className="px-3 py-3 text-right sm:pr-5">Actions</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const baseUnitLabel = STOCK_BASE_UNIT_LABELS[item.baseUnit];
                  const lowStock =
                    item.isActive &&
                    item.totalQuantityAvailable <= item.reorderLevel;

                  return (
                    <tr
                      key={item._id}
                      className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60"
                    >
                      <td className="px-3 py-4 sm:pl-5">
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
                              getStockCategoryClasses(item.itemCategory),
                            )}
                          >
                            <Package className="size-4.5" />
                          </span>
                          <div className="min-w-0">
                            <Link
                              href={`/stock/${item._id}` as Route}
                              title={item.itemName}
                              className={cn(
                                "block truncate text-sm font-semibold text-slate-900 transition-colors",
                                THEME.linkHover,
                              )}
                            >
                              {item.itemName}
                            </Link>
                            <span className="mt-0.5 inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                              {item.itemCode}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <p className="whitespace-nowrap text-sm font-medium text-slate-800">
                          {STOCK_CATEGORY_LABELS[item.itemCategory]}
                        </p>
                        <p className="mt-0.5 whitespace-nowrap text-xs text-slate-500">
                          {item.itemForm
                            ? STOCK_ITEM_FORM_LABELS[item.itemForm]
                            : "Form not specified"}
                        </p>
                      </td>
                      <td className="px-3 py-4 text-sm text-slate-600">
                        {baseUnitLabel}
                      </td>
                      <td className="px-3 py-4">
                        <p
                          className={cn(
                            "whitespace-nowrap text-sm font-semibold",
                            lowStock ? "text-rose-600" : "text-slate-900",
                          )}
                        >
                          {formatStockNumber(item.totalQuantityAvailable)}{" "}
                          <span className="text-xs font-normal text-slate-400">
                            {baseUnitLabel}
                          </span>
                        </p>
                        <p className="mt-0.5 whitespace-nowrap text-xs text-slate-500">
                          of {formatStockNumber(item.totalQuantityPurchased)}{" "}
                          purchased
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-sm font-medium text-slate-800">
                        {formatStockNumber(item.reorderLevel)}{" "}
                        <span className="text-xs font-normal text-slate-400">
                          {baseUnitLabel}
                        </span>
                      </td>
                      <td className="px-3 py-4">
                        <StatusBadge active={item.isActive} />
                      </td>
                      {showActions ? (
                        <td className="px-3 py-4 sm:pr-5">
                          <div className="flex items-center justify-end gap-1">
                            {canViewItem ? (
                              <Link
                                href={`/stock/${item._id}` as Route}
                                className={cn(
                                  "rounded-lg p-2 text-slate-500 transition",
                                  THEME.iconActionHover,
                                )}
                                aria-label={`View ${item.itemName}`}
                                title="View stock item and batches"
                              >
                                <Eye className="size-4" />
                              </Link>
                            ) : null}
                            {canEditItem ? (
                              <Link
                                href={`/stock/${item._id}/edit` as Route}
                                className={cn(
                                  "rounded-lg p-2 text-slate-500 transition",
                                  THEME.iconActionHover,
                                )}
                                aria-label={`Edit ${item.itemName}`}
                                title="Edit stock item"
                              >
                                <Pencil className="size-4" />
                              </Link>
                            ) : null}
                            {canManageItemStatus ? (
                              <button
                                type="button"
                                onClick={() => setStatusTarget(item)}
                                className={cn(
                                  "rounded-lg p-2 transition",
                                  item.isActive
                                    ? "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                    : "text-rose-600 hover:bg-rose-50 hover:text-rose-700",
                                )}
                                aria-label={
                                  item.isActive
                                    ? `Deactivate ${item.itemName}`
                                    : `Activate ${item.itemName}`
                                }
                                title={
                                  item.isActive
                                    ? "Deactivate stock item"
                                    : "Activate stock item"
                                }
                              >
                                <Power className="size-4" />
                              </button>
                            ) : null}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>

            <div className="divide-y divide-slate-100 xl:hidden">
              {items.map((item) => {
                const baseUnitLabel = STOCK_BASE_UNIT_LABELS[item.baseUnit];
                const lowStock =
                  item.isActive &&
                  item.totalQuantityAvailable <= item.reorderLevel;

                return (
                  <article key={item._id} className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          className={cn(
                            "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
                            getStockCategoryClasses(item.itemCategory),
                          )}
                        >
                          <Package className="size-4.5" />
                        </span>
                        <div className="min-w-0">
                          <Link
                            href={`/stock/${item._id}` as Route}
                            className={cn(
                              "block break-words text-sm font-semibold text-slate-900 transition-colors",
                              THEME.linkHover,
                            )}
                          >
                            {item.itemName}
                          </Link>
                          <span className="mt-0.5 inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                            {item.itemCode}
                          </span>
                          <p className="mt-1.5 text-xs leading-5 text-slate-500">
                            {STOCK_CATEGORY_LABELS[item.itemCategory]} •{" "}
                            {item.itemForm
                              ? STOCK_ITEM_FORM_LABELS[item.itemForm]
                              : "Form not specified"}{" "}
                            • {baseUnitLabel}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0">
                        <StatusBadge active={item.isActive} />
                      </div>
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 px-3.5 py-3 text-xs">
                      <div className="min-w-0">
                        <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                          Available stock
                        </dt>
                        <dd
                          className={cn(
                            "mt-1 break-words text-sm font-semibold",
                            lowStock ? "text-rose-600" : "text-slate-900",
                          )}
                        >
                          {formatStockNumber(item.totalQuantityAvailable)}{" "}
                          <span className="text-xs font-normal text-slate-400">
                            {baseUnitLabel}
                          </span>
                        </dd>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          of {formatStockNumber(item.totalQuantityPurchased)}{" "}
                          purchased
                        </p>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                          Reorder level
                        </dt>
                        <dd className="mt-1 break-words text-sm font-medium text-slate-800">
                          {formatStockNumber(item.reorderLevel)}{" "}
                          <span className="text-xs font-normal text-slate-400">
                            {baseUnitLabel}
                          </span>
                        </dd>
                      </div>
                    </dl>

                    {showActions ? (
                      <div className="mt-3 flex items-center justify-end gap-1 border-t border-dashed border-slate-200 pt-2.5">
                        {canViewItem ? (
                          <Link
                            href={`/stock/${item._id}` as Route}
                            className={cn(
                              "rounded-lg p-2 text-slate-500 transition",
                              THEME.iconActionHover,
                            )}
                            aria-label={`View ${item.itemName}`}
                            title="View stock item and batches"
                          >
                            <Eye className="size-4" />
                          </Link>
                        ) : null}
                        {canEditItem ? (
                          <Link
                            href={`/stock/${item._id}/edit` as Route}
                            className={cn(
                              "rounded-lg p-2 text-slate-500 transition",
                              THEME.iconActionHover,
                            )}
                            aria-label={`Edit ${item.itemName}`}
                            title="Edit stock item"
                          >
                            <Pencil className="size-4" />
                          </Link>
                        ) : null}
                        {canManageItemStatus ? (
                          <button
                            type="button"
                            onClick={() => setStatusTarget(item)}
                            className={cn(
                              "rounded-lg p-2 transition",
                              item.isActive
                                ? "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                : "text-rose-600 hover:bg-rose-50 hover:text-rose-700",
                            )}
                            aria-label={
                              item.isActive
                                ? `Deactivate ${item.itemName}`
                                : `Activate ${item.itemName}`
                            }
                            title={
                              item.isActive
                                ? "Deactivate stock item"
                                : "Activate stock item"
                            }
                          >
                            <Power className="size-4" />
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </>
        )}

        {items.length > 0 ? (
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Showing page {page} of {totalPages} ({totalItems} result
              {totalItems === 1 ? "" : "s"})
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

      <ConfirmDialog
        open={statusTarget !== null}
        title={
          statusTarget?.isActive
            ? "Deactivate stock item?"
            : "Activate stock item?"
        }
        description={
          statusTarget?.isActive
            ? `${statusTarget.itemName} will be marked inactive. Existing batches stay intact, but new batches cannot be added until it is active again.`
            : `${statusTarget?.itemName ?? "This item"} will be available again for new batches.`
        }
        confirmLabel={statusTarget?.isActive ? "Deactivate" : "Activate"}
        tone={statusTarget?.isActive ? "danger" : "default"}
        loading={statusSaving}
        onConfirm={() => void handleStatusChange()}
        onClose={() => {
          if (!statusSaving) {
            setStatusTarget(null);
          }
        }}
      />
    </div>
  );
}
