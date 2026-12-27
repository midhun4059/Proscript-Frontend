"use client";

import { IndianRupee } from "lucide-react";

import { cn } from "@/lib/utils/cn";

import type {
  ConsultationFeeOption,
} from "../prescriptions.form";
import type { ConsultationType } from "../prescriptions.types";

type PrescriptionConsultationFeeProps = {
  options: ConsultationFeeOption[];
  value: ConsultationType;
  disabled?: boolean;
  onChange: (value: ConsultationType) => void;
};

function formatFee(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function PrescriptionConsultationFee({
  options,
  value,
  disabled = false,
  onChange,
}: PrescriptionConsultationFeeProps) {
  return (
    <section className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-sm shadow-slate-900/[0.03] sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-[20px] font-bold tracking-tight text-[#153E75] sm:text-[22px]">
            <IndianRupee className="size-5" aria-hidden="true" />
            Consultation Fee
          </h2>
          <p className="mt-1 text-[13px] leading-5 text-[#64748B]">
            Choose the fee for this visit. The selected fee is saved on the
            prescription and appears on the billing receipt.
          </p>
        </div>
      </div>

      <div className="mt-3 border-b border-[#E5E7EB]" />

      <div
        role="radiogroup"
        aria-label="Consultation fee type"
        className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {options.map((option) => {
          const selected = value === option.type;
          const optionDisabled = disabled || !option.available;

          return (
            <button
              key={option.type}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={optionDisabled}
              onClick={() => onChange(option.type)}
              className={cn(
                "flex items-start gap-3 rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/25",
                selected
                  ? "border-[#155EEF] bg-[#F4F8FF] shadow-[0_0_0_1px_rgba(21,94,239,0.12)]"
                  : "border-[#E5E7EB] bg-white hover:border-[#B8CCF8] hover:bg-[#F8FAFF]",
                optionDisabled && "cursor-not-allowed opacity-60 hover:border-[#E5E7EB] hover:bg-white",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex size-4.5 shrink-0 items-center justify-center rounded-full border",
                  selected
                    ? "border-[#155EEF] bg-[#155EEF]"
                    : "border-[#CBD5E1] bg-white",
                )}
              >
                {selected ? (
                  <span className="size-1.5 rounded-full bg-white" />
                ) : null}
              </span>

              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold text-[#172B4D]">
                    {option.label}
                  </span>
                  <span
                    className={cn(
                      "text-[14px] font-bold",
                      selected ? "text-[#155EEF]" : "text-[#153E75]",
                    )}
                  >
                    {option.available ? formatFee(option.amount) : "Unavailable"}
                  </span>
                </span>
                <span className="mt-1 block text-[12px] leading-5 text-[#64748B]">
                  {option.helper}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
