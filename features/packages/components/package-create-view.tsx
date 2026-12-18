"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { ArrowLeft } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorMessage } from "@/lib/api/errors";

import { createPackage } from "../packages.api";
import { usePackagePermissions } from "../packages.permissions";
import { toCreatePackagePayload } from "../packages.utils";
import type { PackageFormValues } from "../packages.validation";
import { PackageForm } from "./package-form";

export function PackageCreateView() {
  const router = useRouter();
  const { canCreate } = usePackagePermissions();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(values: PackageFormValues) {
    setSubmitting(true);
    setSubmitError(null);

    try {
      const created = await createPackage(toCreatePackagePayload(values));
      router.push(`/package/${created._id}` as Route);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (!canCreate) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Packages"
          title="Add package"
          description="Create a package by grouping active medicines."
        />
        <AccessDeniedCard
          title="Adding packages is not enabled for your role"
          description="Your role does not include the package add component permission."
          backHref="/package"
          backLabel="Back to packages"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={"/package" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-950"
      >
        <ArrowLeft className="size-4" />
        Back to packages
      </Link>

      <PageHeader
        eyebrow="Packages"
        title="Add package"
        description="Name the package and add the active medicines it includes."
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <PackageForm
          mode="create"
          submitting={submitting}
          error={submitError}
          submitLabel="Save package"
          onSubmit={handleSubmit}
          onCancel={() => router.push("/package" as Route)}
        />
      </section>
    </div>
  );
}
