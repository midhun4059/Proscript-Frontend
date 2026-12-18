"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ChevronDown, LoaderCircle, Package } from "lucide-react";

import { cn } from "@/lib/utils/cn";

import {
  STOCK_BASE_UNIT_OPTIONS,
  STOCK_ITEM_CATEGORY_OPTIONS,
  STOCK_ITEM_FORM_OPTIONS,
  stockItemFormSchema,
  type StockItemFormValues,
} from "../stock.validation";
import {
  STOCK_BASE_UNIT_LABELS,
  STOCK_CATEGORY_LABELS,
  STOCK_ITEM_FORM_LABELS,
  STOCK_SECTION_THEMES,
} from "../stock.utils";

type StockItemFormProps = {
  mode: "create" | "edit";
  defaultValues?: Partial<StockItemFormValues>;
  submitting: boolean;
  error: string | null;
  submitLabel: string;
  onSubmit: (values: StockItemFormValues) => Promise<void>;
  onCancel: () => void;
};

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const selectClassName = `${inputClassName} appearance-none pr-10`;

export function StockItemForm({
  mode,
  defaultValues,
  submitting,
  error,
  submitLabel,
  onSubmit,
  onCancel,
}: StockItemFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StockItemFormValues>({
    resolver: zodResolver(stockItemFormSchema),
    defaultValues: {
      itemName: defaultValues?.itemName ?? "",
      itemCategory: defaultValues?.itemCategory ?? "MEDICINE",
      itemForm: defaultValues?.itemForm ?? "",
      baseUnit: defaultValues?.baseUnit ?? "TABLET",
      reorderLevel: defaultValues?.reorderLevel ?? "0",
    },
  });

  return (
    <form
      className="space-y-6"
      onSubmit={handleSubmit(async (values) => {
        await onSubmit(values);
      })}
      noValidate
    >
      <div className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
        <span className="rounded-xl bg-white p-2 text-blue-700 shadow-sm ring-1 ring-blue-100">
          <Package className="size-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-blue-950">
            {mode === "create"
              ? "Create the stock item once"
              : "Update stock item details"}
          </p>
          <p className="mt-1 text-xs leading-5 text-blue-800/80">
            {mode === "create"
              ? "Save the item first. You can then add monthly batches with expiry dates and pack quantities from the item page."
              : "Item code stays fixed. Batches remain linked to this item after saving."}
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="itemName"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Item name <span className="text-rose-500">*</span>
          </label>
          <input
            id="itemName"
            type="text"
            maxLength={120}
            placeholder="e.g. Paracetamol 500 mg"
            aria-invalid={errors.itemName ? "true" : "false"}
            className={inputClassName}
            {...register("itemName")}
          />
          {errors.itemName ? (
            <p className="mt-2 text-xs font-medium text-rose-600">
              {errors.itemName.message}
            </p>
          ) : (
            <p className="mt-2 text-xs text-slate-400">
              Use the name your clinic team recognises on the shelf.
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="itemCategory"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Category <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <select
              id="itemCategory"
              aria-invalid={errors.itemCategory ? "true" : "false"}
              className={selectClassName}
              {...register("itemCategory")}
            >
              {STOCK_ITEM_CATEGORY_OPTIONS.map((category) => (
                <option key={category} value={category}>
                  {STOCK_CATEGORY_LABELS[category]}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            />
          </div>
          {errors.itemCategory ? (
            <p className="mt-2 text-xs font-medium text-rose-600">
              {errors.itemCategory.message}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="itemForm"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Item form
          </label>
          <div className="relative">
            <select
              id="itemForm"
              aria-invalid={errors.itemForm ? "true" : "false"}
              className={selectClassName}
              {...register("itemForm")}
            >
              <option value="">Not specified</option>
              {STOCK_ITEM_FORM_OPTIONS.map((form) => (
                <option key={form} value={form}>
                  {STOCK_ITEM_FORM_LABELS[form]}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            />
          </div>
          {errors.itemForm ? (
            <p className="mt-2 text-xs font-medium text-rose-600">
              {errors.itemForm.message}
            </p>
          ) : (
            <p className="mt-2 text-xs text-slate-400">
              Optional — helps distinguish tablets, syrups, and other forms.
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="baseUnit"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Base unit <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <select
              id="baseUnit"
              aria-invalid={errors.baseUnit ? "true" : "false"}
              className={selectClassName}
              {...register("baseUnit")}
            >
              {STOCK_BASE_UNIT_OPTIONS.map((unit) => (
                <option key={unit} value={unit}>
                  {STOCK_BASE_UNIT_LABELS[unit]}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
            />
          </div>
          {errors.baseUnit ? (
            <p className="mt-2 text-xs font-medium text-rose-600">
              {errors.baseUnit.message}
            </p>
          ) : (
            <p className="mt-2 text-xs text-slate-400">
              The smallest unit used for stock counts and batch quantities.
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="reorderLevel"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Reorder level
          </label>
          <input
            id="reorderLevel"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            aria-invalid={errors.reorderLevel ? "true" : "false"}
            className={inputClassName}
            {...register("reorderLevel")}
          />
          {errors.reorderLevel ? (
            <p className="mt-2 text-xs font-medium text-rose-600">
              {errors.reorderLevel.message}
            </p>
          ) : (
            <p className="mt-2 text-xs text-slate-400">
              Minimum available stock that should trigger a reorder alert.
            </p>
          )}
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
            STOCK_SECTION_THEMES.items.primaryButton,
          )}
        >
          {submitting ? <LoaderCircle className="size-4 animate-spin" /> : null}
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
