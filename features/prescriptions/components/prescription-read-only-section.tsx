import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

import { combineDose, type MedicineRowDraft } from "../prescriptions.form";
import { RichTextContent } from "./rich-text-content";

type PrescriptionReadOnlySectionProps = {
  title: string;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function PrescriptionReadOnlySection({
  title,
  icon,
  className,
  children,
}: PrescriptionReadOnlySectionProps) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5",
        className,
      )}
    >
      <h3 className="flex min-w-0 items-center gap-2 text-[17px] font-semibold leading-6 text-[#172B4D] sm:text-[18px]">
        {icon ? (
          <span aria-hidden="true" className="shrink-0 text-[#155EEF]">
            {icon}
          </span>
        ) : null}
        <span className="truncate">{title}</span>
      </h3>

      <div className="mt-3 border-b border-[#E5E7EB]" />
      <div className="min-w-0 pt-4">{children}</div>
    </section>
  );
}

type PrescriptionReadOnlyListProps = {
  items: string[];
  richText?: boolean;
};

export function PrescriptionReadOnlyList({
  items,
  richText = false,
}: PrescriptionReadOnlyListProps) {
  if (items.length === 0) {
    return (
      <p className="text-[13px] italic text-[#64748B]">No items added yet.</p>
    );
  }

  return (
    <ul className="space-y-2">
      {items.map((item, index) => (
        <li
          key={`${index}-${item.slice(0, 24)}`}
          className="flex items-start gap-2.5 rounded-md border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2"
        >
          <span
            aria-hidden="true"
            className="mt-2 size-1.5 shrink-0 rounded-full bg-[#155EEF]"
          />
          <span className="min-w-0 flex-1 break-words text-[13.5px] leading-6 text-[#172B4D]">
            {richText ? <RichTextContent value={item} /> : item}
          </span>
        </li>
      ))}
    </ul>
  );
}

type PrescriptionReadOnlyMedicineTableProps = {
  rows: MedicineRowDraft[];
};

export function PrescriptionReadOnlyMedicineTable({
  rows,
}: PrescriptionReadOnlyMedicineTableProps) {
  if (rows.length === 0) {
    return (
      <p className="text-[13px] italic text-[#64748B]">No items added yet.</p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-[#E5E7EB]">
      <table className="w-full min-w-[760px] border-collapse text-left">
        <thead>
          <tr className="border-b border-[#E5E7EB] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#536273]">
            <th scope="col" className="w-11 px-2.5 py-2.5 text-center">
              SL
            </th>
            <th scope="col" className="min-w-[200px] px-2.5 py-2.5">
              Medicine
            </th>
            <th scope="col" className="w-[130px] px-2.5 py-2.5">
              Dose
            </th>
            <th scope="col" className="w-[130px] px-2.5 py-2.5">
              Frequency
            </th>
            <th scope="col" className="w-[80px] px-2.5 py-2.5">
              Days
            </th>
            <th scope="col" className="min-w-[150px] px-2.5 py-2.5">
              Remarks
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={row.key}
              className="border-b border-[#E5E7EB] text-[13px] leading-5 text-[#172B4D] last:border-b-0"
            >
              <td className="px-2.5 py-2.5 text-center font-medium text-[#536273]">
                {index + 1}
              </td>
              <td className="px-2.5 py-2.5">
                <p className="font-medium">{row.medicineName || "Medicine"}</p>
                {row.medicineMeta ? (
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    {row.medicineMeta}
                  </p>
                ) : null}
              </td>
              <td className="px-2.5 py-2.5">
                {combineDose(row.doseAmount, row.doseUnit) || "—"}
              </td>
              <td className="px-2.5 py-2.5">{row.frequency.trim() || "—"}</td>
              <td className="px-2.5 py-2.5">{row.durationDays.trim() || "—"}</td>
              <td className="px-2.5 py-2.5">{row.remarks.trim() || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
