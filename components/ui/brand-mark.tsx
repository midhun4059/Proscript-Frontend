import { HeartPulse } from "lucide-react";

import { cn } from "@/lib/utils/cn";

type BrandMarkProps = {
  className?: string;
};

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-emerald-500 text-white shadow-lg shadow-teal-900/20 ring-1 ring-white/25",
        className,
      )}
    >
      <HeartPulse className="size-5" strokeWidth={2.2} />
    </span>
  );
}
