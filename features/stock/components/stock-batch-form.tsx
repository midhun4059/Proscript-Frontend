"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import {
  Boxes,
  CalendarDays,
  ChevronDown,
  IndianRupee,
  Layers3,
  LoaderCircle,
  Package,
  Search,
} from "lucide-react";

import { SearchPickerModal } from "@/components/ui/search-picker-modal";
import { cn } from "@/lib/utils/cn";

import { searchStockItems } from "../stock.api";
import type { StockBatchItemRef } from "../stock.types";
import {
  STOCK_BASE_UNIT_LABELS,
  STOCK_CATEGORY_LABELS,
  STOCK_PACK_UNIT_LABELS,
  STOCK_SECTION_THEMES,
  formatStockNumber,
  getStockCategoryClasses,
  getStockItemDisplayMeta,
} from "../stock.utils";
import {
  STOCK_PACK_UNIT_OPTIONS,
  stockBatchFormSchema,
  type StockBatchFormValues,
} from "../stock.validation";

type StockBatchFormProps = {
  mode: "create" | "edit";
  defaultValues?: Partial<StockBatchFormValues>;
  selectedItem?: StockBatchItemRef | null;
  itemLocked?: boolean;
  submitting: boolean;
  error: string | null;
  submitLabel: string;
  onSubmit: (values: StockBatchFormValues) => Promise<void>;
  onCancel: () => void;
};

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const selectClassName = `${inputClassName} appearance-none pr-10`;

function StockItemPickerModal({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (item: StockBatchItemRef) => void;
}) {
  return (
    <SearchPickerModal<StockBatchItemRef>
      title="Select stock item"
      description="Search active stock items by item name or item code. Create the stock item first if it is missing."
      ariaLabel="Search stock item"
      searchLabel="Search stock item"
      placeholder="Type item name or code, e.g. Paracetamol or SI-000001"
      loadingLabel="Searching stock items..."
      emptyHint="Enter at least 3 characters to find a stock item."
      noResultsLabel="No active stock items found for"
      search={searchStockItems}
      onClose={onClose}
      onSelect={onSelect}
      renderItem={(item) => (
        <span className="flex min-w-0 flex-1 items-start gap-3">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full",
              getStockCategoryClasses(item.itemCategory),
              "ring-1",
            )}
          >
            <Package className="size-4" />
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
              {getStockItemDisplayMeta(item)}
            </span>
          </span>
        </span>
      )}
    />
  );
}

export function StockBatchForm({
  mode,
  defaultValues,
  selectedItem,
  itemLocked = false,
  submitting,
  error,
  submitLabel,
  onSubmit,
  onCancel,
}: StockBatchFormProps) {
  const isEdit = mode === "edit";
  const [itemPickerOpen, setItemPickerOpen] = useState(false);
  const [pickedItem, setPickedItem] = useState<StockBatchItemRef | null>(
    selectedItem ?? null,
  );

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<StockBatchFormValues>({
    resolver: zodResolver(stockBatchFormSchema),
    defaultValues: {
      stockItemId: defaultValues?.stockItemId ?? selectedItem?._id ?? "",
      batchNumber: defaultValues?.batchNumber ?? "",
      manufacturer: defaultValues?.manufacturer ?? "",
      manufactureDate: defaultValues?.manufactureDate ?? "",
      expiryDate: defaultValues?.expiryDate ?? "",
      purchasePrice: defaultValues?.purchasePrice ?? "",
      sellingPrice: defaultValues?.sellingPrice ?? "",
      receivedPackCount: defaultValues?.receivedPackCount ?? "1",
      packUnit: defaultValues?.packUnit ?? "STRIP",
      unitsPerPack: defaultValues?.unitsPerPack ?? "1",
    },
  });

  const manufactureDate = useWatch({ control, name: "manufactureDate" });
  const receivedPackCount = useWatch({ control, name: "receivedPackCount" });
  const unitsPerPack = useWatch({ control, name: "unitsPerPack" });

  const parsedPacks = /^\d+$/.test(receivedPackCount)
    ? Number(receivedPackCount)
    : 0;
  const parsedUnits = /^\d+$/.test(unitsPerPack) ? Number(unitsPerPack) : 0;
  const totalBaseUnits =
    parsedPacks > 0 && parsedUnits > 0 ? parsedPacks * parsedUnits : null;
  const baseUnitLabel = pickedItem
    ? STOCK_BASE_UNIT_LABELS[pickedItem.baseUnit]
    : "base units";

  function handleSelectItem(item: StockBatchItemRef) {
    setPickedItem(item);
    setValue("stockItemId", item._id, {
      shouldDirty: true,
      shouldValidate: true,
    });
    setItemPickerOpen(false);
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
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
          <span className="rounded-xl bg-white p-2 text-emerald-700 shadow-sm ring-1 ring-emerald-100">
            <Boxes className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-emerald-950">
              {isEdit
                ? "Update batch details"
                : "Add a monthly stock batch"}
            </p>
            <p className="mt-1 text-xs leading-5 text-emerald-900/75">
              {isEdit
                ? "Manufacturer, dates, and prices can be corrected here. Batch number, item, and received pack quantities stay fixed."
                : "Batch number, manufacturer, dates, and pack quantities are recorded once. Purchased and available quantities are calculated automatically."}
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Package className="size-4 text-slate-400" />
              <label className="text-sm font-medium text-slate-700">
                Stock item <span className="text-rose-500">*</span>
              </label>
            </div>

            {itemLocked && pickedItem ? (
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
                    getStockCategoryClasses(pickedItem.itemCategory),
                  )}
                >
                  <Package className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-slate-950">
                      {pickedItem.itemName}
                    </p>
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200">
                      {pickedItem.itemCode}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {getStockItemDisplayMeta(pickedItem)}
                  </p>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setItemPickerOpen(true)}
                className={cn(
                  "flex min-h-12 w-full items-center gap-3 rounded-xl border bg-white px-3.5 py-2.5 text-left text-sm shadow-sm transition hover:border-emerald-500 focus:border-emerald-500 focus:outline-none focus:ring-4 focus:ring-emerald-500/15",
                  errors.stockItemId
                    ? "border-rose-300"
                    : "border-slate-200",
                )}
              >
                <Search className="size-4 shrink-0 text-slate-400" />
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate",
                    pickedItem ? "text-slate-950" : "text-slate-400",
                  )}
                >
                  {pickedItem
                    ? `${pickedItem.itemName} (${pickedItem.itemCode})`
                    : "Search and select an active stock item"}
                </span>
                {pickedItem ? (
                  <span
                    className={cn(
                      "hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 sm:inline-flex",
                      getStockCategoryClasses(pickedItem.itemCategory),
                    )}
                  >
                    {STOCK_CATEGORY_LABELS[pickedItem.itemCategory]}
                  </span>
                ) : null}
              </button>
            )}
            {errors.stockItemId ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.stockItemId.message}
              </p>
            ) : itemLocked && pickedItem ? (
              <p className="mt-2 text-xs text-slate-400">
                Batches stay attached to this stock item. The item cannot be
                changed after saving.
              </p>
            ) : (
              <p className="mt-2 text-xs text-slate-400">
                Only active stock items can receive a new batch.
              </p>
            )}
            <input type="hidden" {...register("stockItemId")} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="batchNumber"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Batch number <span className="text-rose-500">*</span>
              </label>
              <input
                id="batchNumber"
                type="text"
                maxLength={100}
                disabled={isEdit}
                placeholder="e.g. B2026A"
                aria-invalid={errors.batchNumber ? "true" : "false"}
                className={inputClassName}
                {...register("batchNumber")}
              />
              {errors.batchNumber ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.batchNumber.message}
                </p>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  Unique for this stock item. Stored in uppercase.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="manufacturer"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Manufacturer <span className="text-rose-500">*</span>
              </label>
              <input
                id="manufacturer"
                type="text"
                maxLength={150}
                placeholder="e.g. Cipla"
                aria-invalid={errors.manufacturer ? "true" : "false"}
                className={inputClassName}
                {...register("manufacturer")}
              />
              {errors.manufacturer ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.manufacturer.message}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="rounded-xl bg-white p-2 text-teal-700 shadow-sm ring-1 ring-slate-200">
              <Layers3 className="size-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-950">
                Pack quantity
              </h3>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Enter how the batch was received. Total base units are
                calculated automatically.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="receivedPackCount"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Received packs <span className="text-rose-500">*</span>
              </label>
              <input
                id="receivedPackCount"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                disabled={isEdit}
                aria-invalid={errors.receivedPackCount ? "true" : "false"}
                className={inputClassName}
                {...register("receivedPackCount")}
              />
              {errors.receivedPackCount ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.receivedPackCount.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="packUnit"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Pack unit <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <select
                  id="packUnit"
                  disabled={isEdit}
                  aria-invalid={errors.packUnit ? "true" : "false"}
                  className={selectClassName}
                  {...register("packUnit")}
                >
                  {STOCK_PACK_UNIT_OPTIONS.map((unit) => (
                    <option key={unit} value={unit}>
                      {STOCK_PACK_UNIT_LABELS[unit]}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
              </div>
              {errors.packUnit ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.packUnit.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="unitsPerPack"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Units per pack <span className="text-rose-500">*</span>
              </label>
              <input
                id="unitsPerPack"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                disabled={isEdit}
                aria-invalid={errors.unitsPerPack ? "true" : "false"}
                className={inputClassName}
                {...register("unitsPerPack")}
              />
              {errors.unitsPerPack ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.unitsPerPack.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
            <span className="text-xs font-medium text-slate-500">
              Calculated quantity purchased
            </span>
            <span className="text-sm font-semibold text-slate-950">
              {totalBaseUnits === null
                ? "—"
                : `${formatStockNumber(totalBaseUnits)} ${baseUnitLabel}`}
            </span>
          </div>
        </div>

        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="manufactureDate"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Manufacture date <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <CalendarDays
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="manufactureDate"
                  type="date"
                  aria-invalid={errors.manufactureDate ? "true" : "false"}
                  className={cn(inputClassName, "pl-11")}
                  {...register("manufactureDate")}
                />
              </div>
              {errors.manufactureDate ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.manufactureDate.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="expiryDate"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Expiry date <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <CalendarDays
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="expiryDate"
                  type="date"
                  min={manufactureDate || undefined}
                  aria-invalid={errors.expiryDate ? "true" : "false"}
                  className={cn(inputClassName, "pl-11")}
                  {...register("expiryDate")}
                />
              </div>
              {errors.expiryDate ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.expiryDate.message}
                </p>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  Must be after the manufacture date.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="purchasePrice"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Purchase price{" "}
                <span className="font-normal text-slate-400">
                  (per {baseUnitLabel})
                </span>{" "}
                <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <IndianRupee
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="purchasePrice"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0.00"
                  aria-invalid={errors.purchasePrice ? "true" : "false"}
                  className={cn(inputClassName, "pl-10")}
                  {...register("purchasePrice")}
                />
              </div>
              {errors.purchasePrice ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.purchasePrice.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="sellingPrice"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Selling price{" "}
                <span className="font-normal text-slate-400">
                  (per {baseUnitLabel})
                </span>{" "}
                <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <IndianRupee
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="sellingPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0.00"
                  aria-invalid={errors.sellingPrice ? "true" : "false"}
                  className={cn(inputClassName, "pl-10")}
                  {...register("sellingPrice")}
                />
              </div>
              {errors.sellingPrice ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.sellingPrice.message}
                </p>
              ) : null}
            </div>
          </div>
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
            className={cn(
              "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-70",
              STOCK_SECTION_THEMES.batches.primaryButton,
            )}
          >
            {submitting ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : null}
            {submitting ? "Saving..." : submitLabel}
          </button>
        </div>
      </form>

      {itemPickerOpen ? (
        <StockItemPickerModal
          onClose={() => setItemPickerOpen(false)}
          onSelect={handleSelectItem}
        />
      ) : null}
    </>
  );
}
