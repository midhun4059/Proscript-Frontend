"use client";

import { RefreshCw, LogOut } from "lucide-react";

import { BrandMark } from "@/components/ui/brand-mark";

type SessionErrorStateProps = {
  message: string | null;
  onRetry: () => void;
  onLogout: () => void;
};

export function SessionErrorState({
  message,
  onRetry,
  onLogout,
}: SessionErrorStateProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-900/5">
        <BrandMark className="mx-auto size-14" />
        <h1 className="mt-6 text-xl font-semibold tracking-tight text-slate-950">
          We could not start your session
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {message ??
            "The ProScript server could not be reached. Check your connection and try again."}
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <RefreshCw className="size-4" />
            Try again
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
          >
            <LogOut className="size-4" />
            Clear session
          </button>
        </div>
      </div>
    </div>
  );
}
