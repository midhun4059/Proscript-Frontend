"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils/cn";

import styles from "../appointments-colors.module.css";
import type { AppointmentStatus } from "../appointments.types";
import { getStatusClasses, getStatusDotClass } from "../appointments.utils";
import { APPOINTMENT_STATUS_OPTIONS } from "../appointments.validation";

type AppointmentStatusSelectProps = {
  value: AppointmentStatus;
  disabled?: boolean;
  loading?: boolean;
  label: string;
  onChange: (status: AppointmentStatus) => void;
};

export function AppointmentStatusSelect({
  value,
  disabled = false,
  loading = false,
  label,
  onChange,
}: AppointmentStatusSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled || loading}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((current) => !current)}
        className={cn(styles.statusControl, getStatusClasses(value))}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {loading ? (
            <LoaderCircle className="size-3.5 animate-spin" />
          ) : (
            <span
              aria-hidden="true"
              className={cn(styles.statusDot, getStatusDotClass(value))}
            />
          )}
          <span className="truncate">{value}</span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn("size-3.5 shrink-0 transition", open && "rotate-180")}
        />
      </button>

      {open && !disabled && !loading ? (
        <div
          role="listbox"
          aria-label={`${label} options`}
          className={styles.statusList}
        >
          {APPOINTMENT_STATUS_OPTIONS.map((status) => {
            const selected = status === value;

            return (
              <button
                key={status}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  setOpen(false);
                  if (!selected) onChange(status);
                }}
                className={cn(
                  styles.statusOption,
                  getStatusClasses(status),
                  selected && styles.statusOptionSelected,
                )}
              >
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={cn(styles.statusDot, getStatusDotClass(status))}
                  />
                  {status}
                </span>
                {selected ? <Check className="size-3.5" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
