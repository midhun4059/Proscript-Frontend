"use client";

import { AlertCircle, LoaderCircle } from "lucide-react";

type PrescriptionActionBarProps = {
  mode: "create" | "edit";
  submitting: boolean;
  disabled?: boolean;
  error?: string | null;
  onCancel: () => void;
  onSubmit: () => void;
};

export function PrescriptionActionBar({
  mode,
  submitting,
  disabled = false,
  error,
  onCancel,
  onSubmit,
}: PrescriptionActionBarProps) {
  const submittingLabel = mode === "create" ? "Saving..." : "Updating...";
  const isDisabled = submitting || disabled;
  const submitLabel = mode === "create" ? "Save Prescription" : "Update Prescription";

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-sm shadow-slate-900/[0.03] sm:p-5">
      {error ? (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] leading-5 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1">{error}</span>
        </div>
      ) : null}

      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={isDisabled}
          className="inline-flex h-11 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white px-5 text-sm font-semibold text-[#536273] transition hover:border-[#CBD5E1] hover:text-[#172B4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={isDisabled}
          aria-busy={submitting}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#155EEF] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#004EEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting ? (
            <LoaderCircle
              className="size-4 animate-spin"
              aria-hidden="true"
            />
          ) : null}
          {submitting ? submittingLabel : submitLabel}
        </button>
      </div>
    </div>
  );
}
