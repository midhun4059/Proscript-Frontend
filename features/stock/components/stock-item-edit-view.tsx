"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import {
  AlertCircle,
  ArrowLeft,
  Layers3,
  LoaderCircle,
  RotateCcw,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorMessage } from "@/lib/api/errors";

import {
  getStockBatchesForItem,
  getStockItemById,
  updateStockItem,
} from "../stock.api";
import { useStockPermissions } from "../stock.permissions";
import type { StockBatch, StockItem } from "../stock.types";
import {
  STOCK_BASE_UNIT_LABELS,
  formatStockNumber,
  toStockItemFormValues,
  toUpdateStockItemPayload,
} from "../stock.utils";
import type { StockItemFormValues } from "../stock.validation";
import { StockBatchesTable } from "./stock-batches-table";
import { StockItemForm } from "./stock-item-form";

export function StockItemEditView({ stockItemId }: { stockItemId: string }) {
  const router = useRouter();
  const { canEditItem, canViewBatches } = useStockPermissions();
  const [item, setItem] = useState<StockItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [batches, setBatches] = useState<StockBatch[]>([]);
  const [batchesLoading, setBatchesLoading] = useState(false);
  const [batchesError, setBatchesError] = useState<string | null>(null);
  const [batchesReloadKey, setBatchesReloadKey] = useState(0);

  const loadItem = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getStockItemById(stockItemId);
      setItem(result);
      setLoadError(null);
    } catch (error) {
      setItem(null);
      setLoadError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [stockItemId]);

  const loadBatches = useCallback(async () => {
    if (!canViewBatches) {
      setBatches([]);
      setBatchesError(null);
      setBatchesLoading(false);
      return;
    }

    setBatchesLoading(true);
    try {
      const result = await getStockBatchesForItem(stockItemId);
      setBatches(result);
      setBatchesError(null);
    } catch (error) {
      setBatches([]);
      setBatchesError(getApiErrorMessage(error));
    } finally {
      setBatchesLoading(false);
    }
  }, [canViewBatches, stockItemId]);

  useEffect(() => {
    if (!canEditItem) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data for the edit form.
    void loadItem();
  }, [canEditItem, loadItem]);

  useEffect(() => {
    if (!canEditItem || !canViewBatches) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches linked batches for the selected item.
    void loadBatches();
  }, [batchesReloadKey, canEditItem, canViewBatches, loadBatches]);

  async function handleSubmit(values: StockItemFormValues) {
    if (!item) return;

    const payload = toUpdateStockItemPayload(values, item);

    if (Object.keys(payload).length === 0) {
      setSubmitError("No changes detected. Update a field before saving.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      await updateStockItem(item._id, payload);
      router.push(`/stock/${item._id}` as Route);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (!canEditItem) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Inventory"
          title="Edit stock item"
          description="Update the item's name, category, form, unit, or reorder level."
        />
        <AccessDeniedCard
          title="Editing stock items is not enabled for your role"
          description="Only Super Admin users with stock item edit permission can update stock items."
          backHref="/stock"
          backLabel="Back to stock"
        />
      </div>
    );
  }

  const totalPurchased = item?.totalQuantityPurchased ?? 0;
  const totalAvailable = item?.totalQuantityAvailable ?? 0;
  const baseUnitLabel = item ? STOCK_BASE_UNIT_LABELS[item.baseUnit] : "";

  return (
    <div className="space-y-6">
      <Link
        href={`/stock/${stockItemId}` as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-950"
      >
        <ArrowLeft className="size-4" />
        Back to stock item
      </Link>

      <PageHeader
        eyebrow="Inventory"
        title="Edit stock item"
        description="Update the item details. Existing batches stay linked to this item."
      />

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-teal-700" />
          Loading stock item...
        </div>
      ) : !item ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
            <div className="flex-1">
              {loadError ?? "This stock item could not be loaded."}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadItem()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <StockItemForm
              mode="edit"
              defaultValues={toStockItemFormValues(item)}
              submitting={submitting}
              error={submitError}
              submitLabel="Save changes"
              onSubmit={handleSubmit}
              onCancel={() => router.push(`/stock/${item._id}` as Route)}
            />
          </section>

          {canViewBatches ? (
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-center gap-3">
                  <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                    <Layers3 className="size-4.5" />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold text-slate-950">
                      Stock batches
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Read-only batch details currently linked to this stock
                      item.
                    </p>
                  </div>
                </div>

                {!batchesLoading && !batchesError && batches.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">
                      {batches.length} batch
                      {batches.length === 1 ? "" : "es"}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-700">
                      {formatStockNumber(totalAvailable)} {baseUnitLabel}{" "}
                      available
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-600">
                      {formatStockNumber(totalPurchased)} {baseUnitLabel}{" "}
                      purchased
                    </span>
                  </div>
                ) : null}
              </div>

              {batchesLoading ? (
                <div
                  className="space-y-3 p-5 sm:p-6"
                  aria-label="Loading stock batches"
                >
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-14 animate-pulse rounded-xl bg-slate-100"
                    />
                  ))}
                </div>
              ) : batchesError ? (
                <div className="space-y-4 p-5 sm:p-6">
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
                  >
                    <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
                    <div className="flex-1">
                      {batchesError || "Stock batches could not be loaded."}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBatchesReloadKey((key) => key + 1)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
                  >
                    <RotateCcw className="size-4" />
                    Try again
                  </button>
                </div>
              ) : batches.length === 0 ? (
                <div className="p-5 sm:p-6">
                  <EmptyState
                    icon={<Layers3 className="size-6" />}
                    title="No batches added yet"
                    description="Batch details and available quantities will appear here once a batch is added to this stock item."
                  />
                </div>
              ) : (
                <StockBatchesTable batches={batches} baseUnit={item.baseUnit} />
              )}
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
