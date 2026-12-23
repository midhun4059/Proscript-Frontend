import Link from "next/link";
import type { Route } from "next";
import { AlertCircle, ArrowLeft, LoaderCircle } from "lucide-react";

type PrescriptionBackLinkProps = {
  href?: string;
  label?: string;
};

export function PrescriptionBackLink({
  href = "/prescription",
  label = "Back to Prescriptions",
}: PrescriptionBackLinkProps) {
  return (
    <Link
      href={href as Route}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] transition hover:text-[#155EEF]"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {label}
    </Link>
  );
}

export function PrescriptionLoadingState({
  message = "Loading prescription...",
}: {
  message?: string;
}) {
  return (
    <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white py-16 text-sm text-[#64748B] shadow-sm">
      <LoaderCircle
        className="size-5 animate-spin text-[#155EEF]"
        aria-hidden="true"
      />
      {message}
    </div>
  );
}

type PrescriptionErrorStateProps = {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
};

export function PrescriptionErrorState({
  message,
  onRetry,
  retryLabel = "Try again",
  secondaryHref,
  secondaryLabel,
}: PrescriptionErrorStateProps) {
  return (
    <div className="space-y-4">
      <div
        role="alert"
        className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-700"
      >
        <AlertCircle className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">{message}</div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-semibold text-[#536273] transition hover:border-[#CBD5E1] hover:text-[#172B4D]"
          >
            {retryLabel}
          </button>
        ) : null}
        {secondaryHref && secondaryLabel ? (
          <Link
            href={secondaryHref as Route}
            className="inline-flex items-center gap-2 rounded-xl bg-[#155EEF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#004EEB]"
          >
            {secondaryLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
