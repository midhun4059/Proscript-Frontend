import { cn } from "@/lib/utils/cn";

type StatusBadgeProps = {
  active: boolean;
  activeLabel?: string;
  inactiveLabel?: string;
  inactiveTone?: "danger" | "neutral";
  className?: string;
};

export function StatusBadge({
  active,
  activeLabel = "Active",
  inactiveLabel = "Inactive",
  inactiveTone = "danger",
  className,
}: StatusBadgeProps) {
  const inactiveClassName =
    inactiveTone === "neutral"
      ? "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
      : "bg-rose-50 text-rose-700 ring-1 ring-rose-100";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        active ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100" : inactiveClassName,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          active
            ? "bg-emerald-500"
            : inactiveTone === "neutral"
              ? "bg-slate-400"
              : "bg-rose-500",
        )}
      />
      {active ? activeLabel : inactiveLabel}
    </span>
  );
}
