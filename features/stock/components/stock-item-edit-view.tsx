"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { AlertCircle, ArrowLeft, LoaderCircle } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorMessage } from "@/lib/api/errors";

import { getStockItemById, updateStockItem } from "../stock.api";
import { useStockPermissions } from "../stock.permissions";
import type { StockItem } from "../stock.types";
import {
  toStockItemFormValues,
  toUpdateStockItemPayload,
} from "../stock.utils";
import type { StockItemFormValues } from "../stock.validation";
import { StockItemForm } from "./stock-item-form";

export function StockItemEditView({ stockItemId }: { stockItemId: string }) {
  const router = useRouter();
  const { canEditItem } = useStockPermissions();
  const [item, setItem] = useState<StockItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!canEditItem) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data for the edit form.
    void loadItem();
  }, [canEditItem, loadItem]);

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
      )}
    </div>
  );
}
