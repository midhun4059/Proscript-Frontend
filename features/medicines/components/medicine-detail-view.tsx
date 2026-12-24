"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Clock3,
  LoaderCircle,
  PackagePlus,
  Pencil,
  Pill,
  Route as RouteIcon,
  Stethoscope,
  Syringe,
  Tablets,
  Tag,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useCanAccessModule } from "@/features/permissions/permissions.hooks";
import { getStockItemById } from "@/features/stock/stock.api";
import {
  STOCK_BASE_UNIT_LABELS,
  getStockCategoryClasses,
} from "@/features/stock/stock.utils";
import { getApiErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";

import { getMedicineById } from "../medicines.api";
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
  toMedicineStockItemRef,
} from "../medicines.utils";

function formatConsumableQuantity(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 6,
  }).format(value);
}

function DetailItem({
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
      <span className="mt-0.5 rounded-lg bg-slate-100 p-2 text-slate-500">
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

export function MedicineDetailView({ medicineId }: { medicineId: string }) {
  const { canManageActions } = useMedicinePermissions();
  const canAccessStock = useCanAccessModule("stock_management");

  const [medicine, setMedicine] = useState<Medicine | null>(null);
  const [stockItemRef, setStockItemRef] =
    useState<MedicineStockItemRef | null>(null);
  const [consumableStockItems, setConsumableStockItems] = useState<
    Record<string, MedicineStockItemRef>
  >({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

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

      const resolvedConsumableEntries = await Promise.all(
        (result.consumables ?? []).map(async (consumable) => {
          const consumableStockItemId =
            getMedicineConsumableStockItemId(consumable);

          if (!consumableStockItemId) {
            return null;
          }

          const populated = getMedicineConsumableRef(consumable);

          if (populated) {
            return [consumableStockItemId, populated] as const;
          }

          try {
            const stockItem = await getStockItemById(consumableStockItemId);
            return [
              consumableStockItemId,
              toMedicineStockItemRef(stockItem),
            ] as const;
          } catch {
            return null;
          }
        }),
      );
      const nextConsumableStockItems: Record<
        string,
        MedicineStockItemRef
      > = {};

      for (const entry of resolvedConsumableEntries) {
        if (entry) {
          nextConsumableStockItems[entry[0]] = entry[1];
        }
      }

      setMedicine(result);
      setStockItemRef(resolvedStockItem);
      setConsumableStockItems(nextConsumableStockItems);
      setLoadError(null);
    } catch (error) {
      setMedicine(null);
      setStockItemRef(null);
      setConsumableStockItems({});
      setLoadError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [medicineId]);

  useEffect(() => {
    if (!canManageActions) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data for the selected medicine.
    void loadMedicine();
  }, [canManageActions, loadMedicine, reloadKey]);

  if (!canManageActions) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Formulary"
          title="Medicine details"
          description="Review a medicine and its clinic stock link."
        />
        <AccessDeniedCard
          title="Medicine details are not enabled for your role"
          description="Your role does not include the medicine actions component permission."
          backHref="/medicine"
          backLabel="Back to medicines"
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
        <LoaderCircle className="size-5 animate-spin text-teal-700" />
        Loading medicine...
      </div>
    );
  }

  if (!medicine) {
    return (
      <div className="space-y-5">
        <Link
          href={"/medicine" as Route}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="size-4" />
          Back to medicines
        </Link>
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">
            {loadError ?? "This medicine could not be loaded."}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
        >
          Try again
        </button>
      </div>
    );
  }

  const consumables = medicine.consumables ?? [];

  return (
    <div className="space-y-6">
      <Link
        href={"/medicine" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-950"
      >
        <ArrowLeft className="size-4" />
        Back to medicines
      </Link>

      <PageHeader
        eyebrow="Formulary"
        title={medicine.medicineName}
        description="Medicine profile, clinic stock link, and consumables used per administration."
        actions={
          <Link
            href={`/medicine/${medicine._id}/edit` as Route}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            <Pencil className="size-4" />
            Edit medicine
          </Link>
        }
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 ring-1 ring-sky-200">
            <Pill className="size-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-950">
              Medicine details
            </h2>
            <p className="text-xs text-slate-500">
              Core information recorded for this medicine.
            </p>
          </div>
        </div>

        <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem icon={<Pill className="size-4" />} label="Medicine name">
            {medicine.medicineName}
          </DetailItem>
          <DetailItem
            icon={<Tablets className="size-4" />}
            label="Medicine type"
          >
            {medicine.medicineType}
          </DetailItem>
          <DetailItem
            icon={<RouteIcon className="size-4" />}
            label="Route"
          >
            {medicine.route}
          </DetailItem>
          <DetailItem
            icon={<Stethoscope className="size-4" />}
            label="Available in clinic"
          >
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
                medicine.isAvailableInClinic
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                  : "bg-slate-100 text-slate-600 ring-slate-200",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  medicine.isAvailableInClinic
                    ? "bg-emerald-500"
                    : "bg-slate-400",
                )}
              />
              {medicine.isAvailableInClinic ? "Yes" : "No"}
            </span>
          </DetailItem>
          <DetailItem icon={<Tag className="size-4" />} label="Status">
            <StatusBadge active={medicine.isActive} />
          </DetailItem>
          <DetailItem
            icon={<CalendarDays className="size-4" />}
            label="Recorded on"
          >
            {formatDateTime(medicine.createdAt)}
          </DetailItem>
          <DetailItem
            icon={<Clock3 className="size-4" />}
            label="Last updated"
          >
            {formatDateTime(medicine.updatedAt ?? medicine.createdAt)}
          </DetailItem>
        </dl>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-2xl ring-1",
              medicine.isAvailableInClinic
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : "bg-slate-100 text-slate-500 ring-slate-200",
            )}
          >
            <Stethoscope className="size-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-950">
              Clinic stock link
            </h2>
            <p className="text-xs text-slate-500">
              The stock item this medicine draws from when it is available in
              clinic.
            </p>
          </div>
        </div>

        <div className="mt-5">
          {!medicine.isAvailableInClinic ? (
            <div className="flex items-start gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3.5">
              <span className="rounded-lg bg-white p-2 text-slate-400 ring-1 ring-slate-200">
                <Pill className="size-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-slate-700">
                  No stock link
                </p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  This medicine is not stocked in clinic. Turn on &ldquo;Available
                  in clinic&rdquo; while editing it to link an active medicine
                  stock item.
                </p>
              </div>
            </div>
          ) : stockItemRef ? (
            <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
                    getStockCategoryClasses(stockItemRef.itemCategory),
                  )}
                >
                  <Pill className="size-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-slate-950">
                      {stockItemRef.itemName}
                    </p>
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200">
                      {stockItemRef.itemCode}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {STOCK_BASE_UNIT_LABELS[stockItemRef.baseUnit]} base unit ·
                    Medicine category
                  </p>
                </div>
              </div>
              {canAccessStock ? (
                <Link
                  href={`/stock/${stockItemRef._id}` as Route}
                  className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-950 sm:self-auto"
                >
                  Open stock item
                </Link>
              ) : null}
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
              <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
              <p className="flex-1">
                This medicine is marked available in clinic, but its linked
                stock item could not be loaded. Edit the medicine to select an
                active medicine stock item.
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-2xl ring-1",
              medicine.isAvailableInClinic
                ? "bg-teal-50 text-teal-700 ring-teal-200"
                : "bg-slate-100 text-slate-500 ring-slate-200",
            )}
          >
            <PackagePlus className="size-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-950">
              Consumables per administration
            </h2>
            <p className="text-xs text-slate-500">
              Stock items deducted automatically alongside this medicine when it
              is used in a finalized prescription.
            </p>
          </div>
        </div>

        <div className="mt-5">
          {!medicine.isAvailableInClinic ? (
            <div className="flex items-start gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3.5">
              <span className="rounded-lg bg-white p-2 text-slate-400 ring-1 ring-slate-200">
                <PackagePlus className="size-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-slate-700">
                  Consumables are not configured
                </p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  Consumables can be linked after &ldquo;Available in
                  clinic&rdquo; is turned on while editing this medicine.
                </p>
              </div>
            </div>
          ) : consumables.length === 0 ? (
            <div className="flex items-start gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3.5">
              <span className="rounded-lg bg-white p-2 text-slate-400 ring-1 ring-slate-200">
                <PackagePlus className="size-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-slate-700">
                  No consumables linked
                </p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  Edit this medicine to add active CONSUMABLE stock items and
                  the quantity used per administration.
                </p>
              </div>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {consumables.map((consumable, index) => {
                const consumableStockItemId =
                  getMedicineConsumableStockItemId(consumable);
                const stockItem =
                  consumableStockItems[consumableStockItemId] ??
                  getMedicineConsumableRef(consumable);

                return (
                  <li
                    key={consumableStockItemId || `consumable-${index}`}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
                          stockItem
                            ? getStockCategoryClasses(stockItem.itemCategory)
                            : "bg-slate-100 text-slate-500 ring-slate-200",
                        )}
                      >
                        <Syringe className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-slate-950">
                            {stockItem?.itemName ?? "Linked consumable"}
                          </p>
                          {stockItem ? (
                            <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200">
                              {stockItem.itemCode}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {stockItem
                            ? `${STOCK_BASE_UNIT_LABELS[stockItem.baseUnit]} base unit · Consumable category`
                            : consumableStockItemId ||
                              "Stock item reference unavailable"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <span className="inline-flex items-center rounded-xl bg-white px-3 py-2 text-sm font-semibold text-teal-800 ring-1 ring-teal-200">
                        {formatConsumableQuantity(
                          consumable.quantityPerAdministration,
                        )}{" "}
                        {stockItem
                          ? STOCK_BASE_UNIT_LABELS[stockItem.baseUnit]
                          : "unit"}{" "}
                        / administration
                      </span>
                      {canAccessStock && stockItem ? (
                        <Link
                          href={`/stock/${stockItem._id}` as Route}
                          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-950"
                        >
                          Open stock item
                        </Link>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
