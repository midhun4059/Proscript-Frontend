"use client";

import { useEffect, useId, useRef } from "react";
import {
  AlertCircle,
  CalendarDays,
  Clock3,
  History,
  LoaderCircle,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils/cn";

import type { PrescriptionHistoryItem } from "../prescriptions.types";
import { formatPrescriptionDate } from "../prescriptions.utils";
import { PrescriptionHistoryItemCard } from "./prescription-history-item";

type PrescriptionHistoryDrawerProps = {
  open: boolean;
  onClose: () => void;
  history: PrescriptionHistoryItem[];
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
  currentPrescriptionPublicId: string | null;
  activeDiagnosis?: string | null;
  loadingPublicId?: string | null;
  detailError?: string | null;
  onRetryDetail?: () => void;
  onSelect: (item: PrescriptionHistoryItem) => void;
  disableEscape?: boolean;
};

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

export function PrescriptionHistoryDrawer({
  open,
  onClose,
  history,
  loading,
  error,
  onRetry,
  currentPrescriptionPublicId,
  activeDiagnosis,
  loadingPublicId,
  detailError,
  onRetryDetail,
  onSelect,
  disableEscape = false,
}: PrescriptionHistoryDrawerProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const frame = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;

      const elementToRestore = restoreFocusRef.current;
      restoreFocusRef.current = null;

      if (elementToRestore && document.contains(elementToRestore)) {
        elementToRestore.focus({ preventScroll: true });
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (disableEscape) {
          return;
        }

        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const panel = panelRef.current;

      if (!panel) {
        return;
      }

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (element) =>
          element === document.activeElement ||
          (element.offsetWidth > 0 || element.offsetHeight > 0),
      );

      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;

      if (event.shiftKey) {
        if (
          activeElement === first ||
          activeElement === panel ||
          !panel.contains(activeElement)
        ) {
          event.preventDefault();
          last.focus();
        }
        return;
      }

      if (activeElement === last || !panel.contains(activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [disableEscape, onClose, open]);

  const hasHistory = history.length > 0;
  const latestActivity = hasHistory
    ? formatPrescriptionDate(history[0]?.date)
    : "No visits yet";

  return (
    <div
      aria-hidden={!open}
      inert={!open ? true : undefined}
      className={cn(
        "fixed inset-0 z-50",
        open ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-[#101B35]/45 backdrop-blur-[3px] transition-opacity duration-300 ease-out motion-reduce:transition-none",
          open ? "opacity-100" : "opacity-0",
        )}
      />

      <aside
        ref={panelRef}
        id="prescription-history-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "absolute inset-y-0 right-0 flex w-full max-w-full flex-col overflow-hidden bg-white shadow-2xl shadow-[#101B35]/25 outline-none transition-transform duration-300 ease-out will-change-transform motion-reduce:transition-none sm:w-[min(720px,62vw)] lg:w-[min(720px,42vw)]",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="shrink-0 border-b border-[#EEF2F7] bg-white px-5 pb-4 pt-5 sm:px-6 sm:pb-5 sm:pt-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3.5">
              <span
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#155EEF]"
              >
                <Clock3 className="size-5.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#155EEF]">
                  Patient Records
                </p>
                <h2
                  id={titleId}
                  className="mt-1 text-[24px] font-bold leading-tight tracking-tight text-[#101B35]"
                >
                  Visit History
                </h2>
                <p className="mt-1.5 text-sm leading-5 text-[#64748B]">
                  Track previous consultations and diagnoses
                </p>
              </div>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close visit history"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#64748B] transition hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#101B35] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#64748B]">
                Total Visits
              </p>
              <p className="mt-1.5 text-3xl font-bold leading-none tracking-tight text-[#101B35]">
                {history.length}
              </p>
            </div>
            <span
              aria-hidden="true"
              className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#EEF4FF] text-[#155EEF]"
            >
              <CalendarDays className="size-5.5" />
            </span>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white px-5 py-4 sm:px-6 sm:py-5">
          {detailError ? (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] leading-5 text-rose-700"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p>{detailError}</p>
                {onRetryDetail ? (
                  <button
                    type="button"
                    onClick={onRetryDetail}
                    className="mt-2 inline-flex items-center rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                  >
                    Try again
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {loadingPublicId && !detailError ? (
            <div
              role="status"
              className="mb-4 flex items-center gap-2.5 rounded-xl border border-[#D6E4FF] bg-[#F4F8FF] px-3.5 py-2.5 text-[13px] font-medium text-[#155EEF]"
            >
              <LoaderCircle
                className="size-4 shrink-0 animate-spin"
                aria-hidden="true"
              />
              Loading prescription details...
            </div>
          ) : null}

          {loading && hasHistory ? (
            <div
              role="status"
              className="mb-4 flex items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5 text-[13px] font-medium text-[#64748B]"
            >
              <LoaderCircle
                className="size-4 shrink-0 animate-spin text-[#155EEF]"
                aria-hidden="true"
              />
              Refreshing visit history...
            </div>
          ) : null}

          {error && hasHistory ? (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] leading-5 text-rose-700"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p>{error}</p>
                {onRetry ? (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="mt-2 inline-flex items-center rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                  >
                    Try again
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {loading && !hasHistory ? (
            <div
              aria-busy="true"
              aria-live="polite"
              className="space-y-3"
            >
              <span className="sr-only">Loading prescription history...</span>
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  aria-hidden="true"
                  className="flex items-center gap-3.5 rounded-2xl border border-[#E5E7EB] bg-white p-3.5 sm:gap-4 sm:p-4"
                >
                  <div className="size-14 shrink-0 animate-pulse rounded-xl bg-[#F1F5F9]" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-3.5 w-2/3 animate-pulse rounded bg-[#F1F5F9]" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-[#F1F5F9]" />
                  </div>
                </div>
              ))}
            </div>
          ) : error && !hasHistory ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 px-6 py-10 text-center"
            >
              <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                <AlertCircle className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-[#101B35]">
                Unable to load visit history
              </h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-rose-700">
                {error}
              </p>
              {onRetry ? (
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-4 inline-flex items-center justify-center rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#536273] transition hover:border-[#CBD5E1] hover:text-[#172B4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30"
                >
                  Try again
                </button>
              ) : null}
            </div>
          ) : !hasHistory ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-6 py-10 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-[#94A3B8] shadow-sm">
                <History className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-4 text-sm font-semibold text-[#475569]">
                No previous prescriptions found.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((item, index) => {
                const active =
                  currentPrescriptionPublicId !== null &&
                  item.publicId === currentPrescriptionPublicId;

                return (
                  <PrescriptionHistoryItemCard
                    key={item.publicId}
                    item={item}
                    index={index}
                    active={active}
                    loading={loadingPublicId === item.publicId}
                    diagnosis={active ? activeDiagnosis : null}
                    onSelect={onSelect}
                  />
                );
              })}
            </div>
          )}
        </div>

        <footer className="shrink-0 border-t border-[#E5E7EB] bg-white px-5 py-4 sm:px-6">
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
                Latest Activity
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-[#101B35]">
                {latestActivity}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#94A3B8]">
                Records
              </p>
              <p className="mt-1 text-sm font-semibold text-[#101B35]">
                {history.length}
              </p>
            </div>
          </div>
        </footer>
      </aside>
    </div>
  );
}
