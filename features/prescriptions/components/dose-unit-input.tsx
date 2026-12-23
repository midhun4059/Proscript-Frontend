"use client";

import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils/cn";

import { DOSE_UNIT_OPTIONS } from "../prescriptions.form";

type DoseUnitInputProps = {
  amount: string;
  unit: string;
  onAmountChange: (value: string) => void;
  onUnitChange: (value: string) => void;
  disabled?: boolean;
  amountInvalid?: boolean;
  ariaLabelPrefix?: string;
};

export function DoseUnitInput({
  amount,
  unit,
  onAmountChange,
  onUnitChange,
  disabled = false,
  amountInvalid = false,
  ariaLabelPrefix = "Dose",
}: DoseUnitInputProps) {
  const unitOptions: string[] =
    unit && !DOSE_UNIT_OPTIONS.some((option) => option === unit)
      ? [unit, ...DOSE_UNIT_OPTIONS]
      : [...DOSE_UNIT_OPTIONS];

  return (
    <div
      className={cn(
        "flex h-9 w-full overflow-hidden rounded-[5px] border bg-white transition focus-within:border-[#155EEF] focus-within:ring-2 focus-within:ring-[#155EEF]/10",
        amountInvalid ? "border-rose-400" : "border-[#E5E7EB]",
      )}
    >
      <input
        type="text"
        inputMode="decimal"
        value={amount}
        onChange={(event) => onAmountChange(event.target.value)}
        placeholder="Dose"
        disabled={disabled}
        maxLength={50}
        autoComplete="off"
        aria-label={`${ariaLabelPrefix} amount`}
        className="h-full min-w-0 flex-1 border-0 bg-transparent px-2.5 text-[13px] text-[#172B4D] outline-none placeholder:text-[#94A3B8] disabled:cursor-not-allowed disabled:bg-slate-50"
      />

      <div className="relative flex w-[76px] shrink-0 items-center border-l border-[#E5E7EB]">
        <select
          value={unit}
          onChange={(event) => onUnitChange(event.target.value)}
          disabled={disabled}
          aria-label={`${ariaLabelPrefix} unit`}
          className="h-full w-full appearance-none bg-white pl-2 pr-6 text-[13px] text-[#172B4D] outline-none disabled:cursor-not-allowed disabled:bg-slate-50"
        >
          <option value="">Unit</option>
          {unitOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-1.5 size-3.5 text-[#94A3B8]"
        />
      </div>
    </div>
  );
}
