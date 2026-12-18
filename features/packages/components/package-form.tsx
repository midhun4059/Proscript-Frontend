"use client";

import { useId, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import {
  CircleCheck,
  LoaderCircle,
  Package,
  Pill,
  Plus,
  Search,
  Stethoscope,
  Trash2,
} from "lucide-react";

import { SearchPickerModal } from "@/components/ui/search-picker-modal";
import type { Medicine } from "@/features/medicines/medicines.types";
import { cn } from "@/lib/utils/cn";

import { searchPackageMedicines } from "../packages.api";
import type { PackageMedicineRef } from "../packages.types";
import {
  packageFormSchema,
  type PackageFormValues,
} from "../packages.validation";

type PackageFormProps = {
  mode: "create" | "edit";
  defaultValues?: Partial<PackageFormValues>;
  initialMedicines?: PackageMedicineRef[];
  submitting: boolean;
  error: string | null;
  submitLabel: string;
  onSubmit: (values: PackageFormValues) => Promise<void>;
  onCancel: () => void;
};

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10";

function toMedicineRef(medicine: Medicine): PackageMedicineRef {
  return {
    _id: medicine._id,
    medicineName: medicine.medicineName,
    medicineType: medicine.medicineType,
    route: medicine.route,
    isAvailableInClinic: medicine.isAvailableInClinic,
    isActive: medicine.isActive,
  };
}

function PackageMedicinePickerModal({
  selectedIds,
  onClose,
  onSelect,
}: {
  selectedIds: string[];
  onClose: () => void;
  onSelect: (medicine: Medicine) => void;
}) {
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  return (
    <SearchPickerModal<Medicine>
      title="Add medicines to package"
      description="Search active medicines by name. Results appear automatically after 3 characters. The picker stays open so you can add several medicines; close it when done."
      ariaLabel="Search medicines to add to package"
      searchLabel="Search medicines"
      placeholder="Type a medicine name, e.g. Paracetamol"
      loadingLabel="Searching medicines..."
      emptyHint="Enter at least 3 characters of the medicine name."
      noResultsLabel="No active medicines found for"
      search={searchPackageMedicines}
      onClose={onClose}
      onSelect={onSelect}
      renderItem={(medicine) => {
        const added = selectedSet.has(medicine._id);

        return (
          <span className="flex min-w-0 flex-1 items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-700 ring-1 ring-sky-200">
              <Pill className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="truncate text-sm font-semibold text-[#101B35]">
                  {medicine.medicineName}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  {medicine.medicineType}
                </span>
                {added ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    <CircleCheck className="size-3" />
                    Added
                  </span>
                ) : null}
              </span>
              <span className="mt-1 block text-xs text-slate-500">
                {medicine.route}
                {medicine.isAvailableInClinic
                  ? " · Available in clinic"
                  : " · Not stocked in clinic"}
              </span>
            </span>
          </span>
        );
      }}
    />
  );
}

export function PackageForm({
  mode,
  defaultValues,
  initialMedicines = [],
  submitting,
  error,
  submitLabel,
  onSubmit,
  onCancel,
}: PackageFormProps) {
  const fieldId = useId();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedMedicines, setSelectedMedicines] =
    useState<PackageMedicineRef[]>(initialMedicines);

  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<PackageFormValues>({
    resolver: zodResolver(packageFormSchema),
    defaultValues: {
      packageName: defaultValues?.packageName ?? "",
      description: defaultValues?.description ?? "",
      medicineIds: defaultValues?.medicineIds ?? [],
    },
  });

  function syncMedicineIds(medicines: PackageMedicineRef[]) {
    setValue(
      "medicineIds",
      medicines.map((medicine) => medicine._id),
      { shouldDirty: true, shouldValidate: true },
    );
  }

  function handleSelectMedicine(medicine: Medicine) {
    if (selectedMedicines.some((item) => item._id === medicine._id)) {
      return;
    }

    const next = [...selectedMedicines, toMedicineRef(medicine)];
    setSelectedMedicines(next);
    syncMedicineIds(next);
  }

  function handleRemoveMedicine(medicineId: string) {
    const next = selectedMedicines.filter(
      (item) => item._id !== medicineId,
    );
    setSelectedMedicines(next);
    syncMedicineIds(next);
  }

  const selectedIds = selectedMedicines.map((medicine) => medicine._id);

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
            <Package className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-teal-950">
              {mode === "create" ? "Create a package" : "Update package details"}
            </p>
            <p className="mt-1 text-xs leading-5 text-teal-800/80">
              {mode === "create"
                ? "Group active medicines into a package. The package code is generated automatically after saving."
                : "Update the package name, description, or the medicines included in the package."}
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label
              htmlFor={`${fieldId}-name`}
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Package name <span className="text-rose-500">*</span>
            </label>
            <input
              id={`${fieldId}-name`}
              type="text"
              maxLength={150}
              placeholder="e.g. Fever Care Package"
              aria-invalid={errors.packageName ? "true" : "false"}
              className={inputClassName}
              {...register("packageName")}
            />
            {errors.packageName ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.packageName.message}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor={`${fieldId}-description`}
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Description
              <span className="ml-1 text-xs font-normal text-slate-400">
                (optional)
              </span>
            </label>
            <textarea
              id={`${fieldId}-description`}
              rows={3}
              maxLength={500}
              placeholder="Short note about what this package covers, e.g. medicines for a 3-day fever course."
              aria-invalid={errors.description ? "true" : "false"}
              className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              {...register("description")}
            />
            {errors.description ? (
              <p className="mt-2 text-xs font-medium text-rose-600">
                {errors.description.message}
              </p>
            ) : (
              <p className="mt-2 text-xs text-slate-400">
                Up to 500 characters.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="rounded-xl bg-white p-2 text-teal-700 shadow-sm ring-1 ring-slate-200">
                <Pill className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-950">
                  Medicines <span className="text-rose-500">*</span>
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Add at least one active medicine. Search starts automatically
                  after 3 characters of the medicine name.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:text-slate-950"
            >
              <Plus className="size-4" />
              Add medicine
            </button>
          </div>

          {selectedMedicines.length === 0 ? (
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className={cn(
                "mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl border border-dashed bg-white px-4 py-4 text-sm font-medium text-slate-500 transition hover:border-teal-500 hover:text-teal-700",
                errors.medicineIds
                  ? "border-rose-300"
                  : "border-slate-300",
              )}
            >
              <Search className="size-4" />
              Search and add medicines to this package
            </button>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {selectedMedicines.map((medicine) => (
                <li
                  key={medicine._id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200">
                      <Pill className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-950">
                        {medicine.medicineName}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-200">
                          {medicine.medicineType}
                        </span>
                        <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700 ring-1 ring-violet-200">
                          {medicine.route}
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1",
                            medicine.isAvailableInClinic
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : "bg-slate-100 text-slate-600 ring-slate-200",
                          )}
                        >
                          <Stethoscope className="size-3" />
                          {medicine.isAvailableInClinic
                            ? "In clinic"
                            : "Not stocked"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoveMedicine(medicine._id)}
                    disabled={submitting}
                    className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 transition hover:border-rose-300 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
                  >
                    <Trash2 className="size-3.5" />
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}

          {errors.medicineIds ? (
            <p className="mt-2 text-xs font-medium text-rose-600">
              {errors.medicineIds.message}
            </p>
          ) : selectedMedicines.length > 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              {selectedMedicines.length} medicine
              {selectedMedicines.length === 1 ? "" : "s"} selected in this
              package.
            </p>
          ) : null}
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
        <PackageMedicinePickerModal
          selectedIds={selectedIds}
          onClose={() => setPickerOpen(false)}
          onSelect={handleSelectMedicine}
        />
      ) : null}
    </>
  );
}
