"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
  compact?: boolean;
  label: string;
  onChange: (status: AppointmentStatus) => void;
};

type MenuPosition = {
  top: number;
  left: number;
  placement: "top" | "bottom";
};

const MENU_GAP = 6;
const VIEWPORT_PADDING = 8;
const ESTIMATED_MENU_HEIGHT = 260;
const MENU_WIDTH = 208;

export function AppointmentStatusSelect({
  value,
  disabled = false,
  loading = false,
  compact = false,
  label,
  onChange,
}: AppointmentStatusSelectProps) {
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<MenuPosition | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const triggerRect = trigger.getBoundingClientRect();
    const menuHeight = listRef.current?.offsetHeight ?? ESTIMATED_MENU_HEIGHT;
    const menuWidth = listRef.current?.offsetWidth ?? MENU_WIDTH;
    const spaceBelow =
      window.innerHeight - triggerRect.bottom - MENU_GAP - VIEWPORT_PADDING;
    const spaceAbove =
      triggerRect.top - MENU_GAP - VIEWPORT_PADDING;
    const placement =
      spaceBelow < menuHeight && spaceAbove > spaceBelow ? "top" : "bottom";
    const top =
      placement === "top"
        ? triggerRect.top - MENU_GAP
        : triggerRect.bottom + MENU_GAP;
    const maxLeft = Math.max(
      VIEWPORT_PADDING,
      window.innerWidth - menuWidth - VIEWPORT_PADDING,
    );
    const left = Math.min(
      Math.max(VIEWPORT_PADDING, triggerRect.left),
      maxLeft,
    );

    setMenuPosition((current) =>
      current &&
      current.top === top &&
      current.left === left &&
      current.placement === placement
        ? current
        : { top, left, placement },
    );
  }, []);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (
        !containerRef.current?.contains(target) &&
        !listRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    updateMenuPosition();
    window.addEventListener("resize", updateMenuPosition);
    window.addEventListener("scroll", updateMenuPosition, true);

    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      window.removeEventListener("scroll", updateMenuPosition, true);
    };
  }, [open, updateMenuPosition]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || loading}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => {
          if (open) {
            setOpen(false);
            return;
          }

          updateMenuPosition();
          setOpen(true);
        }}
        className={cn(
          styles.statusControl,
          compact && styles.statusControlCompact,
          getStatusClasses(value),
        )}
      >
        <span
          className={cn(
            "flex min-w-0 items-center truncate",
            compact ? "gap-1.5" : "gap-2",
          )}
        >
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

      {open && !disabled && !loading && menuPosition
        ? createPortal(
            <div
              ref={listRef}
              role="listbox"
              aria-label={`${label} options`}
              className={styles.statusList}
              style={{
                position: "fixed",
                top: menuPosition.top,
                left: menuPosition.left,
                marginTop: 0,
                transform:
                  menuPosition.placement === "top"
                    ? "translateY(-100%)"
                    : undefined,
              }}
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
                        className={cn(
                          styles.statusDot,
                          getStatusDotClass(status),
                        )}
                      />
                      {status}
                    </span>
                    {selected ? <Check className="size-3.5" /> : null}
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
