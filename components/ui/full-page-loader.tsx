import { LoaderCircle } from "lucide-react";

import { BrandMark } from "./brand-mark";

type FullPageLoaderProps = {
  message?: string;
};

export function FullPageLoader({
  message = "Preparing your workspace...",
}: FullPageLoaderProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <div className="flex flex-col items-center gap-5 text-center">
        <BrandMark className="size-14" />
        <div className="space-y-1">
          <p className="text-sm font-semibold tracking-tight text-slate-900">
            ProScript
          </p>
          <p className="text-sm text-slate-500">{message}</p>
        </div>
        <LoaderCircle
          aria-hidden="true"
          className="size-5 animate-spin text-teal-600"
        />
        <span className="sr-only" role="status">
          {message}
        </span>
      </div>
    </div>
  );
}
