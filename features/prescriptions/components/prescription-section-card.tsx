import type { ReactNode } from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils/cn";

type PrescriptionSectionCardProps = {
  title: string;
  icon?: ReactNode;
  menu?: ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  className?: string;
  children: ReactNode;
};

export function PrescriptionSectionCard({
  title,
  icon,
  menu,
  onClose,
  closeLabel,
  className,
  children,
}: PrescriptionSectionCardProps) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex min-w-0 items-center gap-2 text-[17px] font-semibold leading-6 text-[#172B4D] sm:text-[18px]">
          {icon ? (
            <span
              aria-hidden="true"
              className="shrink-0 text-[#155EEF]"
            >
              {icon}
            </span>
          ) : null}
          <span className="truncate">{title}</span>
        </h3>

        <div className="flex shrink-0 items-center gap-1.5">
          {menu}
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel ?? `Remove ${title} section`}
              title={`Remove ${title} section`}
              className="rounded-md p-1.5 text-[#94A3B8] transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-3 border-b border-[#E5E7EB]" />
      <div className="min-w-0 pt-4">{children}</div>
    </section>
  );
}
