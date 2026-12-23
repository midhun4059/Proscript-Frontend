"use client";

import { Trash2 } from "lucide-react";

import { cn } from "@/lib/utils/cn";

import type {
  MedicineRowDraft,
  MedicineRowErrors,
  ResolvedMedicinePackage,
  SelectedMedicineOption,
} from "../prescriptions.form";
import { DoseUnitInput } from "./dose-unit-input";
import { MedicineSearchDropdown } from "./medicine-search-dropdown";

type MedicineTableRowProps = {
  row: MedicineRowDraft;
  index: number;
  sectionLabel: string;
  errors?: MedicineRowErrors;
  disabled?: boolean;
  onChange: (patch: Partial<MedicineRowDraft>) => void;
  onSelectMedicine: (medicine: SelectedMedicineOption) => void;
  onSelectPackage: (pkg: ResolvedMedicinePackage) => void;
  onRemove: () => void;
};

const baseInputClass =
  "h-9 w-full rounded-[5px] border bg-white px-2.5 text-[13px] text-[#172B4D] outline-none transition placeholder:text-[#94A3B8] focus:border-[#155EEF] focus:ring-2 focus:ring-[#155EEF]/10 disabled:cursor-not-allowed disabled:bg-slate-50";

function fieldClass(invalid?: boolean) {
  return cn(
    baseInputClass,
    invalid
      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/10"
      : "border-[#E5E7EB]",
  );
}

export function MedicineTableRow({
  row,
  index,
  sectionLabel,
  errors,
  disabled = false,
  onChange,
  onSelectMedicine,
  onSelectPackage,
  onRemove,
}: MedicineTableRowProps) {
  const rowNumber = index + 1;
  const medicineLabel = row.medicineName.trim() || `${sectionLabel.toLowerCase()} row ${rowNumber}`;

  return (
    <tr className="border-b border-[#E5E7EB] align-top last:border-b-0">
      <td className="px-2.5 py-2.5 text-center text-[13px] font-medium text-[#536273]">
        {rowNumber}
      </td>

      <td className="px-2.5 py-2.5">
        <MedicineSearchDropdown
          medicineId={row.medicineId}
          medicineName={row.medicineName}
          disabled={disabled}
          invalid={errors?.medicineId}
          ariaLabel={`Search medicine for ${sectionLabel.toLowerCase()} row ${rowNumber}`}
          placeholder="Search medicine or package"
          onSelectMedicine={onSelectMedicine}
          onSelectPackage={onSelectPackage}
        />
      </td>

      <td className="px-2.5 py-2.5">
        <DoseUnitInput
          amount={row.doseAmount}
          unit={row.doseUnit}
          disabled={disabled}
          amountInvalid={errors?.doseAmount}
          ariaLabelPrefix={`${sectionLabel} dose row ${rowNumber}`}
          onAmountChange={(value) => onChange({ doseAmount: value })}
          onUnitChange={(value) => onChange({ doseUnit: value })}
        />
      </td>

      <td className="px-2.5 py-2.5">
        <input
          type="text"
          value={row.frequency}
          onChange={(event) => onChange({ frequency: event.target.value })}
          placeholder="e.g. 1-0-1"
          maxLength={200}
          disabled={disabled}
          autoComplete="off"
          aria-label={`${sectionLabel} frequency row ${rowNumber}`}
          className={fieldClass(errors?.frequency)}
        />
      </td>

      <td className="px-2.5 py-2.5">
        <input
          type="number"
          value={row.durationDays}
          onChange={(event) => onChange({ durationDays: event.target.value })}
          placeholder="Days"
          min={1}
          max={3650}
          step={1}
          disabled={disabled}
          inputMode="numeric"
          aria-label={`${sectionLabel} duration in days row ${rowNumber}`}
          className={fieldClass(errors?.durationDays)}
        />
      </td>

      <td className="px-2.5 py-2.5">
        <input
          type="text"
          value={row.remarks}
          onChange={(event) => onChange({ remarks: event.target.value })}
          placeholder="Remarks"
          maxLength={500}
          disabled={disabled}
          autoComplete="off"
          aria-label={`${sectionLabel} remarks row ${rowNumber}`}
          className={fieldClass(errors?.remarks)}
        />
      </td>

      <td className="px-2.5 py-2.5 text-center">
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label={`Remove ${medicineLabel}`}
          title="Remove row"
          className="inline-flex size-8 items-center justify-center rounded-md text-[#94A3B8] transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </td>
    </tr>
  );
}
