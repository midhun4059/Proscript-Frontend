"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Boxes,
  CalendarClock,
  Eye,
  Layers3,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  ShieldAlert,
  Tag,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getApiErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";

import {
  getStockBatchesForItem,
  getStockItemById,
  updateStockItemStatus,
} from "../stock.api";
import { useStockPermissions } from "../stock.permissions";
import type { StockBatch, StockItem } from "../stock.types";
import {
  STOCK_BASE_UNIT_LABELS,
  STOCK_CATEGORY_LABELS,
  STOCK_ITEM_FORM_LABELS,
  STOCK_SECTION_THEMES,
  formatStockCurrency,
  formatStockDate,
  formatStockNumber,
  getBatchExpiryMeta,
  getExpiryBadgeClasses,
  getStockCategoryClasses,
  getStockItemDisplayMeta,
} from "../stock.utils";

const ITEM_THEME = STOCK_SECTION_THEMES.items;
const BATCH_THEME = STOCK_SECTION_THEMES.batches;

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 rounded-lg bg-slate-100 p-2 text-slate-600">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-xs font-medium text-slate-400">{label}</dt>
        <dd className="mt-1 break-words text-sm font-medium leading-6 text-slate-900">
          {children}
        </dd>
      </div>
    </div>
  );
}

export function StockItemDetailView({
  stockItemId,
}: {
  stockItemId: string;
}) {
  const {
    canViewItem,
    canEditItem,
    canManageItemStatus,
    canViewBatches,
    canCreateBatch,
    canEditBatch,
  } = useStockPermissions();

  const [item, setItem] = useState<StockItem | null>(null);
  const [batches, setBatches] = useState<StockBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [statusTarget, setStatusTarget] = useState<StockItem | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const [itemResult, batchResult] = await Promise.all([
        getStockItemById(stockItemId),
        canViewBatches
          ? getStockBatchesForItem(stockItemId)
          : Promise.resolve<StockBatch[]>([]),
      ]);
      setItem(itemResult);
      setBatches(batchResult);
      setLoadError(null);
    } catch (error) {
      setItem(null);
      setBatches([]);
      setLoadError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [canViewBatches, stockItemId]);

  useEffect(() => {
    if (!canViewItem) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data for the selected item.
    void loadDetail();
  }, [canViewItem, loadDetail, reloadKey]);

  async function handleStatusChange() {
    if (!statusTarget) return;

    setStatusSaving(true);
    try {
      const updated = await updateStockItemStatus(
        statusTarget._id,
        !statusTarget.isActive,
      );
      setItem(updated);
      setStatusTarget(null);
      setReloadKey((key) => key + 1);
    } catch {
      // The API client surfaces the backend message as a toast.
    } finally {
      setStatusSaving(false);
    }
  }

  if (!canViewItem) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Inventory"
          title="Stock item details"
          description="Review stock item details and its batches."
        />
        <AccessDeniedCard
          title="Stock item details are not enabled for your role"
          description="Your role does not include the component permission required to view stock items."
          backHref="/stock"
          backLabel="Back to stock items"
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
        <LoaderCircle className="size-5 animate-spin text-teal-700" />
        Loading stock item...
      </div>
    );
  }

  if (!item) {
    return (
      <div className="space-y-5">
        <Link
          href={"/stock" as Route}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="size-4" />
          Back to stock items
        </Link>
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">
            {loadError ?? "This stock item could not be loaded."}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
        >
          <RotateCcw className="size-4" />
          Try again
        </button>
      </div>
    );
  }

  const totalPurchased = batches.reduce(
    (sum, batch) => sum + batch.quantityPurchased,
    0,
  );
  const totalAvailable = batches.reduce(
    (sum, batch) => sum + batch.quantityAvailable,
    0,
  );
  const expiredCount = batches.filter(
    (batch) => getBatchExpiryMeta(batch.expiryDate).tone === "expired",
  ).length;
  const expiringSoonCount = batches.filter(
    (batch) => getBatchExpiryMeta(batch.expiryDate).tone === "soon",
  ).length;
  const lowStock = item.isActive && totalAvailable <= item.reorderLevel;
  const baseUnitLabel = STOCK_BASE_UNIT_LABELS[item.baseUnit];
  const canAddBatch = canCreateBatch && item.isActive;

  return (
    <div className="space-y-6">
      <Link
        href={"/stock" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-950"
      >
        <ArrowLeft className="size-4" />
        Back to stock items
      </Link>

      <PageHeader
        eyebrow="Inventory"
        title={item.itemName}
        description={getStockItemDisplayMeta(item)}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canManageItemStatus ? (
              <button
                type="button"
                onClick={() => setStatusTarget(item)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-950"
              >
                <Power className="size-4" />
                {item.isActive ? "Deactivate" : "Activate"}
              </button>
            ) : null}
            {canEditItem ? (
              <Link
                href={`/stock/${item._id}/edit` as Route}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition",
                  ITEM_THEME.secondaryHover,
                )}
              >
                <Pencil className="size-4" />
                Edit item
              </Link>
            ) : null}
            {canAddBatch ? (
              <Link
                href={
                  `/stock/batches/new?stockItemId=${encodeURIComponent(item._id)}` as Route
                }
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition",
                  BATCH_THEME.primaryButton,
                )}
              >
                <Plus className="size-4" />
                Add batch
              </Link>
            ) : null}
          </div>
        }
      />

      {!item.isActive ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
          <AlertTriangle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">
            This stock item is inactive. Existing batches remain visible, but
            new batches cannot be added until the item is activated again.
          </div>
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Available stock
              </p>
              <p
                className={cn(
                  "mt-2 text-2xl font-semibold",
                  lowStock ? "text-rose-600" : "text-slate-950",
                )}
              >
                {formatStockNumber(totalAvailable)}{" "}
                <span className="text-sm font-medium text-slate-400">
                  {baseUnitLabel}
                </span>
              </p>
            </div>
            <span
              className={cn(
                "rounded-xl p-3",
                lowStock
                  ? "bg-rose-50 text-rose-600"
                  : "bg-emerald-50 text-emerald-700",
              )}
            >
              {lowStock ? (
                <ShieldAlert className="size-5" />
              ) : (
                <Boxes className="size-5" />
              )}
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {lowStock
              ? `At or below reorder level (${formatStockNumber(item.reorderLevel)} ${baseUnitLabel}).`
              : `Reorder level: ${formatStockNumber(item.reorderLevel)} ${baseUnitLabel}.`}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Purchased stock
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {formatStockNumber(totalPurchased)}{" "}
                <span className="text-sm font-medium text-slate-400">
                  {baseUnitLabel}
                </span>
              </p>
            </div>
            <span className="rounded-xl bg-slate-100 p-3 text-slate-600">
              <Package className="size-5" />
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Total base units received across all batches.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Batches
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {batches.length}
              </p>
            </div>
            <span className="rounded-xl bg-sky-50 p-3 text-sky-700">
              <Layers3 className="size-5" />
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {expiredCount > 0
              ? `${expiredCount} expired batch${expiredCount === 1 ? "" : "es"} on record.`
              : expiringSoonCount > 0
                ? `${expiringSoonCount} batch${expiringSoonCount === 1 ? "" : "es"} expiring within 30 days.`
                : "No expired batches on record."}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Status
              </p>
              <div className="mt-2">
                <StatusBadge active={item.isActive} />
              </div>
            </div>
            <span className="rounded-xl bg-slate-100 p-3 text-slate-600">
              <Tag className="size-5" />
            </span>
          </div>
          <p className="mt-3 font-mono text-xs text-slate-500">
            {item.itemCode}
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex size-11 items-center justify-center rounded-2xl ring-1",
              getStockCategoryClasses(item.itemCategory),
            )}
          >
            <Package className="size-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-950">
              Item details
            </h2>
            <p className="text-xs text-slate-500">
              Fixed identity and stock settings for this item.
            </p>
          </div>
        </div>

        <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <InfoRow icon={<Tag className="size-4" />} label="Item code">
            <span className="font-mono text-xs">{item.itemCode}</span>
          </InfoRow>
          <InfoRow
            icon={<Package className="size-4" />}
            label="Category"
          >
            {STOCK_CATEGORY_LABELS[item.itemCategory]}
          </InfoRow>
          <InfoRow
            icon={<Layers3 className="size-4" />}
            label="Item form"
          >
            {item.itemForm
              ? STOCK_ITEM_FORM_LABELS[item.itemForm]
              : "Not specified"}
          </InfoRow>
          <InfoRow icon={<Boxes className="size-4" />} label="Base unit">
            {baseUnitLabel}
          </InfoRow>
          <InfoRow
            icon={<ShieldAlert className="size-4" />}
            label="Reorder level"
          >
            {formatStockNumber(item.reorderLevel)} {baseUnitLabel}
          </InfoRow>
          <InfoRow
            icon={<CalendarClock className="size-4" />}
            label="Last updated"
          >
            {formatDateTime(item.updatedAt ?? item.createdAt)}
          </InfoRow>
        </dl>
      </section>

      {canViewBatches ? (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
                <Layers3 className="size-4.5" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-950">
                  Batches
                </h2>
                <p className="text-xs text-slate-500">
                  Each batch added for this item, ordered by earliest expiry.
                </p>
              </div>
            </div>
            {canAddBatch ? (
              <Link
                href={
                  `/stock/batches/new?stockItemId=${encodeURIComponent(item._id)}` as Route
                }
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-950"
              >
                <Plus className="size-4" />
                Add batch
              </Link>
            ) : null}
          </div>

          {batches.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<Layers3 className="size-6" />}
                title="No batches added yet"
                description={
                  item.isActive
                    ? "Add the first batch received for this item with its manufacturer, expiry date, and pack quantity."
                    : "Activate this item before adding a batch."
                }
                action={
                  canAddBatch ? (
                    <Link
                      href={
                        `/stock/batches/new?stockItemId=${encodeURIComponent(item._id)}` as Route
                      }
                      className={cn(
                        "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition",
                        BATCH_THEME.primaryButton,
                      )}
                    >
                      <Plus className="size-4" />
                      Add first batch
                    </Link>
                  ) : null
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                    <th className="px-5 py-3">Batch</th>
                    <th className="px-5 py-3">Manufacturer</th>
                    <th className="px-5 py-3">Expiry</th>
                    <th className="px-5 py-3">Purchased</th>
                    <th className="px-5 py-3">Available</th>
                    <th className="px-5 py-3">Purchase price</th>
                    <th className="px-5 py-3">Selling price</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {batches.map((batch) => {
                    const expiry = getBatchExpiryMeta(batch.expiryDate);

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
                              BATCH_THEME.linkHover,
                            )}
                          >
                            {batch.batchNumber}
                          </Link>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {batch.receivedPackCount} ×{" "}
                            {batch.packUnit.toLowerCase()} (
                            {batch.unitsPerPack} {baseUnitLabel}/pack)
                          </p>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {batch.manufacturer}
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm font-medium text-slate-800">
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
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {formatStockNumber(batch.quantityPurchased)}{" "}
                          <span className="text-xs text-slate-400">
                            {baseUnitLabel}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm font-semibold text-slate-900">
                          {formatStockNumber(batch.quantityAvailable)}{" "}
                          <span className="text-xs font-normal text-slate-400">
                            {baseUnitLabel}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {formatStockCurrency(batch.purchasePrice)}
                        </td>
                        <td className="px-5 py-4 text-sm font-medium text-slate-800">
                          {formatStockCurrency(batch.sellingPrice)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              href={`/stock/batches/${batch._id}` as Route}
                              className={cn(
                                "rounded-lg p-2 text-slate-500 transition",
                                BATCH_THEME.iconActionHover,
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
                                  BATCH_THEME.iconActionHover,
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
        </section>
      ) : null}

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
