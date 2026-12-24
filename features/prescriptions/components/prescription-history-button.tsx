"use client";

import { History } from "lucide-react";

import { cn } from "@/lib/utils/cn";

type PrescriptionHistoryButtonProps = {
  open: boolean;
  onToggle: () => void;
  disabled?: boolean;
};

export function PrescriptionHistoryButton({
  open,
  onToggle,
  disabled = false,
}: PrescriptionHistoryButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-expanded={open}
      aria-controls="prescription-history-drawer"
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl border px-4 text-sm font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto",
        open
          ? "border-[#155EEF] bg-[#EEF4FF] text-[#155EEF]"
          : "border-[#D6E4FF] bg-white text-[#155EEF] hover:border-[#93B4F5] hover:bg-[#F4F8FF]",
      )}
    >
      <History className="size-4" aria-hidden="true" />
      History
    </button>
  );
}
