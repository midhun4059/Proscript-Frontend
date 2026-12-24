"use client";

import { ChevronRight, LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils/cn";

import type { PrescriptionHistoryItem } from "../prescriptions.types";
import {
  formatPrescriptionDate,
  getPrescriptionHistoryDateParts,
} from "../prescriptions.utils";

type PrescriptionHistoryItemCardProps = {
  item: PrescriptionHistoryItem;
  index: number;
  active: boolean;
  loading: boolean;
  diagnosis?: string | null;
  onSelect: (item: PrescriptionHistoryItem) => void;
};

export function PrescriptionHistoryItemCard({
  item,
  index,
  active,
  loading,
  diagnosis,
  onSelect,
}: PrescriptionHistoryItemCardProps) {
  const { weekday, day } = getPrescriptionHistoryDateParts(item.date);
  const formattedDate = formatPrescriptionDate(item.date);
  const diagnosisLabel = diagnosis?.trim() || null;

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      disabled={loading}
      aria-current={active ? "true" : undefined}
      aria-busy={loading || undefined}
      className={cn(
        "group flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/35 disabled:cursor-wait sm:gap-4 sm:p-4",
        active
          ? "border-[#B9D2FF] bg-[#EEF4FF] shadow-[0_2px_12px_rgba(21,94,239,0.08)] hover:border-[#93B4F5]"
          : "border-[#E5E7EB] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex w-14 shrink-0 flex-col items-center justify-center rounded-xl px-2 py-2.5 transition-colors duration-200",
          active
            ? "bg-[#155EEF] text-white"
            : "bg-[#F1F5F9] text-[#475569]",
        )}
      >
        <span className="text-[10px] font-bold uppercase leading-none tracking-[0.12em]">
          {weekday}
        </span>
        <span className="mt-1 text-xl font-bold leading-none">{day}</span>
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "text-sm font-semibold leading-5",
              active ? "text-[#153E75]" : "text-[#101B35]",
            )}
          >
            Prescription #{index + 1}
          </span>
          {active ? (
            <span className="inline-flex items-center rounded-full bg-[#155EEF] px-2 py-0.5 text-[10px] font-bold uppercase leading-4 tracking-[0.12em] text-white">
              Current
            </span>
          ) : null}
        </span>

        <span
          className={cn(
            "mt-1 block text-xs font-medium leading-5",
            active ? "text-[#3D5A80]" : "text-[#64748B]",
          )}
        >
          {formattedDate}
        </span>

        {diagnosisLabel ? (
          <span
            title={diagnosisLabel}
            className={cn(
              "mt-1 block truncate text-xs font-medium leading-5",
              active ? "text-[#3D5A80]" : "text-[#64748B]",
            )}
          >
            {diagnosisLabel}
          </span>
        ) : null}
      </span>

      {loading ? (
        <LoaderCircle
          className="size-4.5 shrink-0 animate-spin text-[#155EEF]"
          aria-hidden="true"
        />
      ) : (
        <ChevronRight
          aria-hidden="true"
          className={cn(
            "size-4.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5",
            active ? "text-[#155EEF]" : "text-[#94A3B8]",
          )}
        />
      )}
    </button>
  );
}
