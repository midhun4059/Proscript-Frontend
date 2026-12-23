"use client";

import { Package, Pill, Plus } from "lucide-react";

import {
  MAX_PRESCRIPTION_MEDICINE_ROWS,
  type MedicineRowDraft,
  type MedicineRowErrorMap,
  type MedicineTableSectionKey,
  type ResolvedMedicinePackage,
  type SelectedMedicineOption,
} from "../prescriptions.form";
import { MedicineTableRow } from "./medicine-table-row";
import { PrescriptionSectionCard } from "./prescription-section-card";

type MedicineTableProps = {
  sectionKey: MedicineTableSectionKey;
  title: string;
  rows: MedicineRowDraft[];
  errors?: MedicineRowErrorMap;
  disabled?: boolean;
  className?: string;
  onAddRow: () => void;
  onSelectMedicine: (rowKey: string, medicine: SelectedMedicineOption) => void;
  onSelectPackage: (rowKey: string, pkg: ResolvedMedicinePackage) => void;
  onChangeRow: (rowKey: string, patch: Partial<MedicineRowDraft>) => void;
  onRemoveRow: (rowKey: string) => void;
  onClose: () => void;
};

const tableHeaders = [
  { label: "SL", className: "w-11 text-center" },
  { label: "Medicine", className: "min-w-[230px]" },
  { label: "Dose", className: "w-[170px]" },
  { label: "Frequency", className: "w-[130px]" },
  { label: "Days", className: "w-[86px]" },
  { label: "Remarks", className: "min-w-[150px]" },
  { label: "Action", className: "w-14 text-center" },
] as const;

export function MedicineTable({
  sectionKey,
  title,
  rows,
  errors,
  disabled = false,
  className,
  onAddRow,
  onSelectMedicine,
  onSelectPackage,
  onChangeRow,
  onRemoveRow,
  onClose,
}: MedicineTableProps) {
  const isMedications = sectionKey === "medications";
  const sectionLabel = isMedications ? "Medication" : "Supplement";
  const addLabel = isMedications ? "Add Medicine" : "Add Supplement";
  const emptyLabel = isMedications
    ? "No medicines added yet."
    : "No supplements added yet.";

  return (
    <PrescriptionSectionCard
      title={title}
      icon={
        isMedications ? (
          <Pill className="size-4" />
        ) : (
          <Package className="size-4" />
        )
      }
      className={className}
      onClose={onClose}
      closeLabel={`Remove ${title} section`}
      menu={
        <button
          type="button"
          onClick={onAddRow}
          disabled={disabled || rows.length >= MAX_PRESCRIPTION_MEDICINE_ROWS}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md bg-[#155EEF] px-2.5 text-[12px] font-semibold text-white transition hover:bg-[#004EEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          {addLabel}
        </button>
      }
    >
      {rows.length === 0 ? (
        <p className="text-[13px] italic text-[#64748B]">{emptyLabel}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
          <table className="w-full min-w-[880px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#536273]">
                {tableHeaders.map((header) => (
                  <th
                    key={header.label}
                    scope="col"
                    className={`px-2.5 py-2.5 ${header.className}`}
                  >
                    {header.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <MedicineTableRow
                  key={row.key}
                  row={row}
                  index={index}
                  sectionLabel={sectionLabel}
                  errors={errors?.[row.key]}
                  disabled={disabled}
                  onChange={(patch) => onChangeRow(row.key, patch)}
                  onSelectMedicine={(medicine) =>
                    onSelectMedicine(row.key, medicine)
                  }
                  onSelectPackage={(pkg) => onSelectPackage(row.key, pkg)}
                  onRemove={() => onRemoveRow(row.key)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PrescriptionSectionCard>
  );
}
