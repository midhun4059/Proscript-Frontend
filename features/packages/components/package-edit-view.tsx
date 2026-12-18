"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { AlertCircle, ArrowLeft, LoaderCircle } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorMessage } from "@/lib/api/errors";

import { getPackageById, updatePackage } from "../packages.api";
import { usePackagePermissions } from "../packages.permissions";
import type { MedicinePackage } from "../packages.types";
import {
  getPackageMedicineRefs,
  toPackageFormValues,
  toUpdatePackagePayload,
} from "../packages.utils";
import type { PackageFormValues } from "../packages.validation";
import { PackageForm } from "./package-form";

export function PackageEditView({ packageId }: { packageId: string }) {
  const router = useRouter();
  const { canManageActions } = usePackagePermissions();

  const [pkg, setPkg] = useState<MedicinePackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadPackage = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getPackageById(packageId);
      setPkg(result);
      setLoadError(null);
    } catch (error) {
      setPkg(null);
      setLoadError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [packageId]);

  useEffect(() => {
    if (!canManageActions) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data for the edit form.
    void loadPackage();
  }, [canManageActions, loadPackage]);

  async function handleSubmit(values: PackageFormValues) {
    if (!pkg) return;

    const payload = toUpdatePackagePayload(values, pkg);

    if (Object.keys(payload).length === 0) {
      setSubmitError("No changes detected. Update a field before saving.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      await updatePackage(pkg._id, payload);
      router.push(`/package/${pkg._id}` as Route);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (!canManageActions) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Packages"
          title="Edit package"
          description="Update package details and its medicines."
        />
        <AccessDeniedCard
          title="Editing packages is not enabled for your role"
          description="Your role does not include the package actions component permission."
          backHref="/package"
          backLabel="Back to packages"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={`/package/${packageId}` as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-950"
      >
        <ArrowLeft className="size-4" />
        Back to package
      </Link>

      <PageHeader
        eyebrow="Packages"
        title="Edit package"
        description="Update the package name, description, and included medicines."
      />

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-teal-700" />
          Loading package...
        </div>
      ) : !pkg ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
            <div className="flex-1">
              {loadError ?? "This package could not be loaded."}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadPackage()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
          >
            Try again
          </button>
        </div>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <PackageForm
            mode="edit"
            defaultValues={toPackageFormValues(pkg)}
            initialMedicines={getPackageMedicineRefs(pkg)}
            submitting={submitting}
            error={submitError}
            submitLabel="Save changes"
            onSubmit={handleSubmit}
            onCancel={() => router.push(`/package/${pkg._id}` as Route)}
          />
        </section>
      )}
    </div>
  );
}
