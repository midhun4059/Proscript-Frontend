"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  LoaderCircle,
  RotateCcw,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";

import { createStockBatch, getStockItemById } from "../stock.api";
import { useStockPermissions } from "../stock.permissions";
import type { StockItem } from "../stock.types";
import {
  STOCK_SECTION_THEMES,
  toCreateStockBatchPayload,
} from "../stock.utils";
import type { StockBatchFormValues } from "../stock.validation";
import { StockBatchForm } from "./stock-batch-form";

export function StockBatchCreateView({
  initialStockItemId,
}: {
  initialStockItemId?: string;
}) {
  const router = useRouter();
  const { canCreateBatch } = useStockPermissions();

  const [initialItem, setInitialItem] = useState<StockItem | null>(null);
  const [itemLoading, setItemLoading] = useState(
    Boolean(initialStockItemId),
  );
  const [itemError, setItemError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadInitialItem = useCallback(async () => {
    if (!initialStockItemId) return;

    setItemLoading(true);
    try {
      const result = await getStockItemById(initialStockItemId);
      setInitialItem(result);
      setItemError(null);
    } catch (error) {
      setInitialItem(null);
      setItemError(getApiErrorMessage(error));
    } finally {
      setItemLoading(false);
    }
  }, [initialStockItemId]);

  useEffect(() => {
    if (!canCreateBatch || !initialStockItemId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the preselected stock item.
    void loadInitialItem();
  }, [canCreateBatch, initialStockItemId, loadInitialItem]);

  async function handleSubmit(values: StockBatchFormValues) {
    setSubmitting(true);
    setSubmitError(null);

    try {
      const created = await createStockBatch(toCreateStockBatchPayload(values));
      const targetItemId =
        typeof created.stockItemId === "string"
          ? created.stockItemId
          : created.stockItemId._id;
      router.push(`/stock/${targetItemId}` as Route);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  const backHref = initialStockItemId
    ? (`/stock/${initialStockItemId}` as Route)
    : ("/stock/batches" as Route);
  const backLabel = initialStockItemId
    ? "Back to stock item"
    : "Back to batches";

  if (!canCreateBatch) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Inventory"
          title="Add stock batch"
          description="Add a batch received against an existing stock item."
        />
        <AccessDeniedCard
          title="Adding stock batches is not enabled for your role"
          description="Only Super Admin users with stock batch create permission can add batches."
          backHref="/stock/batches"
          backLabel="Back to batches"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-950"
      >
        <ArrowLeft className="size-4" />
        {backLabel}
      </Link>

      <PageHeader
        eyebrow="Inventory"
        title="Add stock batch"
        description={
          initialStockItemId
            ? "Record a new batch received for this stock item."
            : "Select the stock item first, then record the batch received."
        }
      />

      {initialStockItemId && itemLoading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-teal-700" />
          Loading stock item...
        </div>
      ) : initialStockItemId && itemError ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
            <div className="flex-1">{itemError}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadInitialItem()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
            >
              <RotateCcw className="size-4" />
              Try again
            </button>
            <Link
              href={"/stock/batches/new" as Route}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition",
                STOCK_SECTION_THEMES.batches.primaryButton,
              )}
            >
              Choose a different item
            </Link>
          </div>
        </div>
      ) : initialItem && !initialItem.isActive ? (
        <div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-semibold text-amber-950">
                {initialItem.itemName} is inactive
              </p>
              <p className="mt-1 text-sm leading-6 text-amber-800">
                New batches cannot be added to an inactive stock item.
                Activate the item first, then add its batch.
              </p>
            </div>
          </div>
          <Link
            href={`/stock/${initialItem._id}` as Route}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-amber-900 transition hover:border-amber-400"
          >
            <ArrowLeft className="size-4" />
            Open stock item
          </Link>
        </div>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <StockBatchForm
            mode="create"
            defaultValues={
              initialStockItemId
                ? { stockItemId: initialStockItemId }
                : undefined
            }
            selectedItem={initialItem}
            itemLocked={Boolean(initialStockItemId && initialItem)}
            submitting={submitting}
            error={submitError}
            submitLabel="Save batch"
            onSubmit={handleSubmit}
            onCancel={() => router.push(backHref)}
          />
        </section>
      )}
    </div>
  );
}
