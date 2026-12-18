"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { AlertCircle, ArrowLeft, LoaderCircle } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorMessage } from "@/lib/api/errors";

import {
  getStockBatchById,
  getStockItemById,
  updateStockBatch,
} from "../stock.api";
import { useStockPermissions } from "../stock.permissions";
import type {
  StockBatch,
  StockBatchItemRef,
} from "../stock.types";
import {
  getStockBatchItem,
  getStockBatchItemId,
  toStockBatchFormValues,
  toUpdateStockBatchPayload,
} from "../stock.utils";
import type { StockBatchFormValues } from "../stock.validation";
import { StockBatchForm } from "./stock-batch-form";

export function StockBatchEditView({ stockBatchId }: { stockBatchId: string }) {
  const router = useRouter();
  const { canEditBatch } = useStockPermissions();

  const [batch, setBatch] = useState<StockBatch | null>(null);
  const [itemRef, setItemRef] = useState<StockBatchItemRef | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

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
    if (!canEditBatch) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data for the edit form.
    void loadBatch();
  }, [canEditBatch, loadBatch]);

  async function handleSubmit(values: StockBatchFormValues) {
    if (!batch) return;

    const payload = toUpdateStockBatchPayload(values, batch);

    if (Object.keys(payload).length === 0) {
      setSubmitError("No changes detected. Update a field before saving.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      await updateStockBatch(batch._id, payload);
      router.push(`/stock/batches/${batch._id}` as Route);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (!canEditBatch) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Inventory"
          title="Edit stock batch"
          description="Correct batch manufacturer, dates, or prices."
        />
        <AccessDeniedCard
          title="Editing stock batches is not enabled for your role"
          description="Only Super Admin users with stock batch edit permission can update batches."
          backHref="/stock/batches"
          backLabel="Back to batches"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={`/stock/batches/${stockBatchId}` as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-950"
      >
        <ArrowLeft className="size-4" />
        Back to batch
      </Link>

      <PageHeader
        eyebrow="Inventory"
        title="Edit stock batch"
        description="Update manufacturer, manufacture date, expiry date, or prices. Batch number, stock item, and received quantities stay fixed."
      />

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-teal-700" />
          Loading stock batch...
        </div>
      ) : !batch ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
            <div className="flex-1">
              {loadError ?? "This stock batch could not be loaded."}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadBatch()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
          >
            Try again
          </button>
        </div>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <StockBatchForm
            mode="edit"
            defaultValues={toStockBatchFormValues(batch)}
            selectedItem={itemRef}
            itemLocked
            submitting={submitting}
            error={submitError}
            submitLabel="Save changes"
            onSubmit={handleSubmit}
            onCancel={() => router.push(`/stock/batches/${batch._id}` as Route)}
          />
        </section>
      )}
    </div>
  );
}
