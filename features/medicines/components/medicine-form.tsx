"use client";

import { useId, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  CircleCheck,
  LoaderCircle,
  Pill,
  Search,
  Stethoscope,
  Trash2,
} from "lucide-react";

import { SearchPickerModal } from "@/components/ui/search-picker-modal";
import type { StockItem } from "@/features/stock/stock.types";
import {
  STOCK_BASE_UNIT_LABELS,
  getStockCategoryClasses,
} from "@/features/stock/stock.utils";
import { cn } from "@/lib/utils/cn";

import { searchMedicineStockItems } from "../medicines.api";
import type { MedicineStockItemRef } from "../medicines.types";
import {
  MEDICINE_ROUTE_SUGGESTIONS,
  MEDICINE_TYPE_SUGGESTIONS,
  medicineFormSchema,
  type MedicineFormValues,
} from "../medicines.validation";

type MedicineFormProps = {
  mode: "create" | "edit";
  defaultValues?: Partial<MedicineFormValues>;
  selectedStockItem?: MedicineStockItemRef | null;
  submitting: boolean;
  error: string | null;
  submitLabel: string;
  onSubmit: (values: MedicineFormValues) => Promise<void>;
  onCancel: () => void;
};

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10";

function MedicineStockItemPickerModal({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (item: StockItem) => void;
}) {
  return (
    <SearchPickerModal<StockItem>
      title="Select medicine stock item"
      description="Search active stock items in the MEDICINE category by item name or item code. Results appear automatically after 3 characters."
      ariaLabel="Search medicine stock item"
      searchLabel="Search stock item"
      placeholder="Type item name or code, e.g. Paracetamol or SI-000001"
      loadingLabel="Searching stock items..."
      emptyHint="Enter at least 3 characters of the stock item name."
      noResultsLabel="No active medicine stock items found for"
      search={searchMedicineStockItems}
      onClose={onClose}
      onSelect={onSelect}
      renderItem={(item) => (
        <span className="flex min-w-0 flex-1 items-start gap-3">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full ring-1",
              getStockCategoryClasses(item.itemCategory),
            )}
          >
            <Pill className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="truncate text-sm font-semibold text-[#101B35]">
                {item.itemName}
              </span>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                {item.itemCode}
              </span>
            </span>
            <span className="mt-1 block text-xs text-slate-500">
              {STOCK_BASE_UNIT_LABELS[item.baseUnit]} base unit
            </span>
          </span>
        </span>
      )}
    />
  );
}

export function MedicineForm({
  mode,
  defaultValues,
  selectedStockItem,
  submitting,
  error,
  submitLabel,
  onSubmit,
  onCancel,
}: MedicineFormProps) {
  const fieldId = useId();
  const typeListId = `${fieldId}-medicine-types`;
  const routeListId = `${fieldId}-medicine-routes`;

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickedStockItem, setPickedStockItem] =
    useState<MedicineStockItemRef | null>(selectedStockItem ?? null);

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<MedicineFormValues>({
    resolver: zodResolver(medicineFormSchema),
    defaultValues: {
      medicineName: defaultValues?.medicineName ?? "",
      medicineType: defaultValues?.medicineType ?? "",
      route: defaultValues?.route ?? "",
      isAvailableInClinic: defaultValues?.isAvailableInClinic ?? false,
      stockItemId: defaultValues?.stockItemId ?? "",
    },
  });

  const isAvailableInClinic = useWatch({
    control,
    name: "isAvailableInClinic",
  });

  function handleToggleClinic() {
    const nextValue = !isAvailableInClinic;

    setValue("isAvailableInClinic", nextValue, {
      shouldDirty: true,
      shouldValidate: true,
    });
    setValue(
      "stockItemId",
      nextValue ? pickedStockItem?._id ?? "" : "",
      { shouldDirty: true, shouldValidate: true },
    );
  }

  function handleSelectStockItem(item: StockItem) {
    setPickedStockItem({
      _id: item._id,
      itemCode: item.itemCode,
      itemName: item.itemName,
      itemCategory: item.itemCategory,
      baseUnit: item.baseUnit,
    });
    setValue("stockItemId", item._id, {
      shouldDirty: true,
      shouldValidate: true,
    });
    setPickerOpen(false);
  }

  function handleRemoveStockItem() {
    setPickedStockItem(null);
    setValue("stockItemId", "", {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  return (
    <>
      <form
        className="space-y-6"
        onSubmit={handleSubmit(async (values) => {
          await onSubmit(values);
        })}
        noValidate
      >
        <div className="flex items-start gap-3 rounded-2xl border border-teal-100 bg-teal-50/60 p-4">
          <span className="rounded-xl bg-white p-2 text-teal-700 shadow-sm ring-1 ring-teal-100">
            <Pill className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-teal-950">
              {mode === "create" ? "Add a medicine" : "Update medicine details"}
            </p>
            <p className="mt-1 text-xs leading-5 text-teal-800/80">
              {mode === "create"
                ? "Record the medicine name, type, and route. Link it to a stock item when the clinic keeps it in inventory."
                : "Medicine name, type, route, and clinic stock link can be updated. The medicine stays available to existing records."}
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor={`${fieldId}-name`}
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Medicine name <span className="text-rose-500">*</span>
            </label>
            <input
              id={`${fieldId}-name`}
              type="text"
              maxLength={150}
              placeholder="e.g. Paracetamol 500 mg"
              aria-invalid={errors.medicineName ? "true" : "false"}
              className={inputClassName}
              {...register("medicineName")}
            />
            {errors.medicineName ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.medicineName.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor={`${fieldId}-type`}
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Medicine type <span className="text-rose-500">*</span>
            </label>
            <input
              id={`${fieldId}-type`}
              type="text"
              maxLength={50}
              list={typeListId}
              placeholder="e.g. TABLET"
              aria-invalid={errors.medicineType ? "true" : "false"}
              className={inputClassName}
              {...register("medicineType")}
            />
            <datalist id={typeListId}>
              {MEDICINE_TYPE_SUGGESTIONS.map((type) => (
                <option key={type} value={type} />
              ))}
            </datalist>
            {errors.medicineType ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.medicineType.message}
              </p>
            ) : (
              <p className="mt-2 text-xs text-slate-400">
                Choose a suggestion or enter a custom type. Saved in uppercase.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor={`${fieldId}-route`}
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Route <span className="text-rose-500">*</span>
            </label>
            <input
              id={`${fieldId}-route`}
              type="text"
              maxLength={50}
              list={routeListId}
              placeholder="e.g. ORAL"
              aria-invalid={errors.route ? "true" : "false"}
              className={inputClassName}
              {...register("route")}
            />
            <datalist id={routeListId}>
              {MEDICINE_ROUTE_SUGGESTIONS.map((route) => (
                <option key={route} value={route} />
              ))}
            </datalist>
            {errors.route ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.route.message}
              </p>
            ) : (
              <p className="mt-2 text-xs text-slate-400">
                How the medicine is administered. Saved in uppercase.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="rounded-xl bg-white p-2 text-teal-700 shadow-sm ring-1 ring-slate-200">
                <Stethoscope className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-950">
                  Available in clinic
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Turn this on when the clinic stocks this medicine and should
                  link it to a stock item.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isAvailableInClinic}
              aria-label="Medicine is available in clinic"
              onClick={handleToggleClinic}
              className={cn(
                "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition focus:outline-none focus-visible:ring-4 focus-visible:ring-teal-500/20",
                isAvailableInClinic ? "bg-teal-600" : "bg-slate-300",
              )}
            >
              <span
                className={cn(
                  "inline-block size-5 transform rounded-full bg-white shadow transition",
                  isAvailableInClinic ? "translate-x-6" : "translate-x-1",
                )}
              />
            </button>
          </div>

          {isAvailableInClinic ? (
            <div className="mt-5 border-t border-slate-200 pt-5">
              <div className="mb-2 flex items-center gap-2">
                <Pill className="size-4 text-slate-400" />
                <label className="text-sm font-medium text-slate-700">
                  Linked stock item <span className="text-rose-500">*</span>
                </label>
              </div>

              {pickedStockItem ? (
                <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
                        getStockCategoryClasses(
                          pickedStockItem.itemCategory,
                        ),
                      )}
                    >
                      <Pill className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-950">
                          {pickedStockItem.itemName}
                        </p>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                          {pickedStockItem.itemCode}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {STOCK_BASE_UNIT_LABELS[pickedStockItem.baseUnit]} base
                        unit · Medicine category
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPickerOpen(true)}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
                    >
                      <Search className="size-3.5" />
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveStockItem}
                      className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 transition hover:border-rose-300 hover:bg-rose-50"
                    >
                      <Trash2 className="size-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className={cn(
                    "flex min-h-12 w-full items-center gap-3 rounded-xl border bg-white px-3.5 py-2.5 text-left text-sm shadow-sm transition hover:border-teal-500 focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10",
                    errors.stockItemId
                      ? "border-rose-300"
                      : "border-slate-200",
                  )}
                >
                  <Search className="size-4 shrink-0 text-slate-400" />
                  <span className="min-w-0 flex-1 truncate text-slate-400">
                    Search and select an active medicine stock item
                  </span>
                </button>
              )}

              {errors.stockItemId ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.stockItemId.message}
                </p>
              ) : (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                  <CircleCheck className="size-3.5" />
                  Only active stock items in the MEDICINE category can be
                  linked. Search starts automatically after 3 characters.
                </p>
              )}

              <input type="hidden" {...register("stockItemId")} />
            </div>
          ) : (
            <input type="hidden" {...register("stockItemId")} />
          )}
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            {error}
          </div>
        ) : null}

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? <LoaderCircle className="size-4 animate-spin" /> : null}
            {submitting ? "Saving..." : submitLabel}
          </button>
        </div>
      </form>

      {pickerOpen ? (
        <MedicineStockItemPickerModal
          onClose={() => setPickerOpen(false)}
          onSelect={handleSelectStockItem}
        />
      ) : null}
    </>
  );
}
