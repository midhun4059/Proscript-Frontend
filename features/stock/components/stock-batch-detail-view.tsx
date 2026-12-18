"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ArrowLeft,
  Boxes,
  CalendarDays,
  Factory,
  IndianRupee,
  Layers3,
  LoaderCircle,
  Package,
  Pencil,
  RotateCcw,
  Tag,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";

import {
  getStockBatchById,
  getStockItemById,
} from "../stock.api";
import { useStockPermissions } from "../stock.permissions";
import type {
  StockBatch,
  StockBatchItemRef,
} from "../stock.types";
import {
  STOCK_BASE_UNIT_LABELS,
  STOCK_PACK_UNIT_LABELS,
  STOCK_SECTION_THEMES,
  formatStockCurrency,
  formatStockDate,
  formatStockNumber,
  getBatchExpiryMeta,
  getExpiryBadgeClasses,
  getStockBatchItem,
  getStockBatchItemId,
  getStockCategoryClasses,
  getStockItemDisplayMeta,
} from "../stock.utils";

const BATCH_THEME = STOCK_SECTION_THEMES.batches;

function DetailRow({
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

export function StockBatchDetailView({
  stockBatchId,
}: {
  stockBatchId: string;
}) {
  const { canViewBatches, canEditBatch } = useStockPermissions();

  const [batch, setBatch] = useState<StockBatch | null>(null);
  const [itemRef, setItemRef] = useState<StockBatchItemRef | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const loadBatch = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getStockBatchById(stockBatchId);
      let resolvedItem = getStockBatchItem(result);

      if (!resolvedItem) {
        const stockItem = await getStockItemById(
          getStockBatchItemId(result),
        );
        resolvedItem = {
          _id: stockItem._id,
          itemCode: stockItem.itemCode,
          itemName: stockItem.itemName,
          itemCategory: stockItem.itemCategory,
          itemForm: stockItem.itemForm,
          baseUnit: stockItem.baseUnit,
        };
      }

      setBatch(result);
      setItemRef(resolvedItem);
      setLoadError(null);
    } catch (error) {
      setBatch(null);
      setItemRef(null);
      setLoadError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [stockBatchId]);

  useEffect(() => {
    if (!canViewBatches) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data for the selected batch.
    void loadBatch();
  }, [canViewBatches, loadBatch, reloadKey]);

  if (!canViewBatches) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Inventory"
          title="Batch details"
          description="Review a stock batch and its linked stock item."
        />
        <AccessDeniedCard
          title="Stock batches are not enabled for your role"
          description="Your role does not include the component permission required to view stock batches."
          backHref="/stock/batches"
          backLabel="Back to batches"
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
        <LoaderCircle className="size-5 animate-spin text-teal-700" />
        Loading stock batch...
      </div>
    );
  }

  if (!batch || !itemRef) {
    return (
      <div className="space-y-5">
        <Link
          href={"/stock/batches" as Route}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="size-4" />
          Back to batches
        </Link>
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">
            {loadError ?? "This stock batch could not be loaded."}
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

  const expiry = getBatchExpiryMeta(batch.expiryDate);
  const baseUnitLabel = STOCK_BASE_UNIT_LABELS[itemRef.baseUnit];

  return (
    <div className="space-y-6">
      <Link
        href={"/stock/batches" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-950"
      >
        <ArrowLeft className="size-4" />
        Back to batches
      </Link>

      <PageHeader
        eyebrow="Inventory"
        title={`Batch ${batch.batchNumber}`}
        description={`${itemRef.itemName} · ${itemRef.itemCode}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/stock/${itemRef._id}` as Route}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-950"
            >
              <Package className="size-4" />
              View stock item
            </Link>
            {canEditBatch ? (
              <Link
                href={`/stock/batches/${batch._id}/edit` as Route}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition",
                  BATCH_THEME.primaryButton,
                )}
              >
                <Pencil className="size-4" />
                Edit batch
              </Link>
            ) : null}
          </div>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Available
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {formatStockNumber(batch.quantityAvailable)}{" "}
                <span className="text-sm font-medium text-slate-400">
                  {baseUnitLabel}
                </span>
              </p>
            </div>
            <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
              <Boxes className="size-5" />
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Purchased
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {formatStockNumber(batch.quantityPurchased)}{" "}
                <span className="text-sm font-medium text-slate-400">
                  {baseUnitLabel}
                </span>
              </p>
            </div>
            <span className="rounded-xl bg-slate-100 p-3 text-slate-600">
              <Layers3 className="size-5" />
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Expiry
              </p>
              <p className="mt-2 text-lg font-semibold text-slate-950">
                {formatStockDate(batch.expiryDate)}
              </p>
            </div>
            <span
              className={cn(
                "rounded-xl p-3",
                expiry.tone === "expired"
                  ? "bg-rose-50 text-rose-600"
                  : expiry.tone === "soon"
                    ? "bg-amber-50 text-amber-600"
                    : "bg-emerald-50 text-emerald-700",
              )}
            >
              <CalendarDays className="size-5" />
            </span>
          </div>
          <span
            className={cn(
              "mt-3 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1",
              getExpiryBadgeClasses(expiry.tone),
            )}
          >
            {expiry.label}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                Pack received
              </p>
              <p className="mt-2 text-lg font-semibold text-slate-950">
                {batch.receivedPackCount}{" "}
                {STOCK_PACK_UNIT_LABELS[batch.packUnit]}
                {batch.receivedPackCount === 1 ? "" : "s"}
              </p>
            </div>
            <span className="rounded-xl bg-sky-50 p-3 text-sky-700">
              <Package className="size-5" />
            </span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {formatStockNumber(batch.unitsPerPack)} {baseUnitLabel} per pack
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-base font-semibold text-slate-950">
          Batch details
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Identity and pack quantities are fixed once the batch is saved.
          Manufacturer, dates, and prices can be corrected.
        </p>

        <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <DetailRow icon={<Tag className="size-4" />} label="Batch number">
            {batch.batchNumber}
          </DetailRow>
          <DetailRow
            icon={<Factory className="size-4" />}
            label="Manufacturer"
          >
            {batch.manufacturer}
          </DetailRow>
          <DetailRow
            icon={<CalendarDays className="size-4" />}
            label="Manufacture date"
          >
            {formatStockDate(batch.manufactureDate)}
          </DetailRow>
          <DetailRow
            icon={<CalendarDays className="size-4" />}
            label="Expiry date"
          >
            {formatStockDate(batch.expiryDate)}
          </DetailRow>
          <DetailRow
            icon={<IndianRupee className="size-4" />}
            label={`Purchase price per ${baseUnitLabel}`}
          >
            {formatStockCurrency(batch.purchasePrice)}
          </DetailRow>
          <DetailRow
            icon={<IndianRupee className="size-4" />}
            label={`Selling price per ${baseUnitLabel}`}
          >
            {formatStockCurrency(batch.sellingPrice)}
          </DetailRow>
          <DetailRow
            icon={<Layers3 className="size-4" />}
            label="Received packs"
          >
            {batch.receivedPackCount}{" "}
            {STOCK_PACK_UNIT_LABELS[batch.packUnit]}
            {batch.receivedPackCount === 1 ? "" : "s"} ×{" "}
            {formatStockNumber(batch.unitsPerPack)} {baseUnitLabel}
          </DetailRow>
          <DetailRow
            icon={<CalendarDays className="size-4" />}
            label="Recorded on"
          >
            {formatDateTime(batch.createdAt)}
          </DetailRow>
          <DetailRow
            icon={<CalendarDays className="size-4" />}
            label="Last updated"
          >
            {formatDateTime(batch.updatedAt ?? batch.createdAt)}
          </DetailRow>
        </dl>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-11 items-center justify-center rounded-2xl ring-1",
                getStockCategoryClasses(itemRef.itemCategory),
              )}
            >
              <Package className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-slate-400">
                Linked stock item
              </p>
              <h2 className="mt-0.5 text-base font-semibold text-slate-950">
                {itemRef.itemName}
              </h2>
              <p className="text-xs text-slate-500">
                {itemRef.itemCode} · {getStockItemDisplayMeta(itemRef)}
              </p>
            </div>
          </div>
          <Link
            href={`/stock/${itemRef._id}` as Route}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-950"
          >
            Open item
          </Link>
        </div>
      </section>
    </div>
  );
}
