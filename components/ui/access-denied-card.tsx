import Link from "next/link";
import type { Route } from "next";
import { ArrowLeft, ShieldX } from "lucide-react";

type AccessDeniedCardProps = {
  title?: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
};

export function AccessDeniedCard({
  title = "You do not have access to this action",
  description = "This action is not enabled for your role. Ask an administrator to review your role permissions.",
  backHref,
  backLabel = "Go back",
}: AccessDeniedCardProps) {
  return (
    <div className="rounded-3xl border border-amber-200 bg-amber-50/60 px-6 py-10 text-center sm:px-10">
      <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-white text-amber-600 shadow-sm ring-1 ring-amber-100">
        <ShieldX className="size-6" />
      </span>
      <h2 className="mt-4 text-lg font-semibold tracking-tight text-slate-950">
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
        {description}
      </p>
      {backHref ? (
        <Link
          href={backHref as Route}
          className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          <ArrowLeft className="size-4" />
          {backLabel}
        </Link>
      ) : null}
    </div>
  );
}
