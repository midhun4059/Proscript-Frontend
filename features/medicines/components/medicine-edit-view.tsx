"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { AlertCircle, ArrowLeft, LoaderCircle } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { getStockItemById } from "@/features/stock/stock.api";
import { getApiErrorMessage } from "@/lib/api/errors";

import { getMedicineById, updateMedicine } from "../medicines.api";
import { useMedicinePermissions } from "../medicines.permissions";
import type {
  Medicine,
  MedicineStockItemRef,
} from "../medicines.types";
import {
  getMedicineConsumableRef,
  getMedicineConsumableStockItemId,
  getMedicineStockItem,
  getMedicineStockItemId,
  toMedicineFormValues,
  toMedicineStockItemRef,
  toUpdateMedicinePayload,
} from "../medicines.utils";
import type { MedicineFormValues } from "../medicines.validation";
import { MedicineForm } from "./medicine-form";

export function MedicineEditView({ medicineId }: { medicineId: string }) {
  const router = useRouter();
  const { canManageActions } = useMedicinePermissions();

  const [medicine, setMedicine] = useState<Medicine | null>(null);
  const [stockItemRef, setStockItemRef] =
    useState<MedicineStockItemRef | null>(null);
  const [consumableStockItemRefs, setConsumableStockItemRefs] = useState<
    MedicineStockItemRef[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadMedicine = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getMedicineById(medicineId);
      let resolvedStockItem = getMedicineStockItem(result);
      const stockItemId = getMedicineStockItemId(result);

      if (!resolvedStockItem && stockItemId) {
        try {
          const stockItem = await getStockItemById(stockItemId);
          resolvedStockItem = toMedicineStockItemRef(stockItem);
        } catch {
          resolvedStockItem = null;
        }
      }

      const resolvedConsumables = await Promise.all(
        (result.consumables ?? []).map(async (consumable) => {
          const populated = getMedicineConsumableRef(consumable);

          if (populated) {
            return populated;
          }

          const consumableStockItemId =
            getMedicineConsumableStockItemId(consumable);

          if (!consumableStockItemId) {
            return null;
          }

          try {
            const stockItem = await getStockItemById(consumableStockItemId);
            return toMedicineStockItemRef(stockItem);
          } catch {
            return null;
          }
        }),
      );

      setMedicine(result);
      setStockItemRef(resolvedStockItem);
      setConsumableStockItemRefs(
        resolvedConsumables.filter(
          (item): item is MedicineStockItemRef => item !== null,
        ),
      );
      setLoadError(null);
    } catch (error) {
      setMedicine(null);
      setStockItemRef(null);
      setConsumableStockItemRefs([]);
      setLoadError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [medicineId]);

  useEffect(() => {
    if (!canManageActions) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data for the edit form.
    void loadMedicine();
  }, [canManageActions, loadMedicine]);

  async function handleSubmit(values: MedicineFormValues) {
    if (!medicine) return;

    const payload = toUpdateMedicinePayload(values, medicine);

    if (Object.keys(payload).length === 0) {
      setSubmitError("No changes detected. Update a field before saving.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      await updateMedicine(medicine._id, payload);
      router.push(`/medicine/${medicine._id}` as Route);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (!canManageActions) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Formulary"
          title="Edit medicine"
          description="Update medicine details and its clinic stock link."
        />
        <AccessDeniedCard
          title="Editing medicines is not enabled for your role"
          description="Your role does not include the medicine actions component permission."
          backHref="/medicine"
          backLabel="Back to medicines"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={`/medicine/${medicineId}` as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-950"
      >
        <ArrowLeft className="size-4" />
        Back to medicine
      </Link>

      <PageHeader
        eyebrow="Formulary"
        title="Edit medicine"
        description="Update the medicine details. Turn on clinic availability to link it to a medicine stock item."
      />

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-teal-700" />
          Loading medicine...
        </div>
      ) : !medicine ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
            <div className="flex-1">
              {loadError ?? "This medicine could not be loaded."}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadMedicine()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
          >
            Try again
          </button>
        </div>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <MedicineForm
            mode="edit"
            defaultValues={toMedicineFormValues(medicine)}
            selectedStockItem={stockItemRef}
            initialConsumableItems={consumableStockItemRefs}
            submitting={submitting}
            error={submitError}
            submitLabel="Save changes"
            onSubmit={handleSubmit}
            onCancel={() => router.push(`/medicine/${medicine._id}` as Route)}
          />
        </section>
      )}
    </div>
  );
}
