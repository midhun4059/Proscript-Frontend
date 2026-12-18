"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Clock3,
  LoaderCircle,
  Package,
  Pencil,
  Pill,
  Power,
  Stethoscope,
  Tag,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";

import {
  getPackageById,
  updatePackageStatus,
} from "../packages.api";
import { usePackagePermissions } from "../packages.permissions";
import type { MedicinePackage } from "../packages.types";
import {
  getPackageMedicineRefs,
  getPackageMedicineIds,
} from "../packages.utils";

function DetailItem({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 rounded-lg bg-slate-100 p-2 text-slate-500">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-xs font-medium text-slate-400">{label}</dt>
        <dd className="mt-1 break-words text-sm font-medium leading-6 text-slate-900">
          {children}
        </dd>
      </div>
    </div>
  );
}

export function PackageDetailView({ packageId }: { packageId: string }) {
  const { canManageActions, canManageStatus } = usePackagePermissions();
  const canOpenMedicineDetail = useHasComponentPermission(
    "medicine_management",
    "medicine_actions",
  );

  const [pkg, setPkg] = useState<MedicinePackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [statusSaving, setStatusSaving] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);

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
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data for the selected package.
    void loadPackage();
  }, [canManageActions, loadPackage, reloadKey]);

  async function handleStatusChange() {
    if (!pkg) return;

    setStatusSaving(true);
    try {
      await updatePackageStatus(pkg._id, !pkg.isActive);
      setStatusDialogOpen(false);
      setReloadKey((key) => key + 1);
    } catch {
      // The API client surfaces the backend message as a toast.
    } finally {
      setStatusSaving(false);
    }
  }

  if (!canManageActions) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Packages"
          title="Package details"
          description="Review a package and the medicines it includes."
        />
        <AccessDeniedCard
          title="Package details are not enabled for your role"
          description="Your role does not include the package actions component permission."
          backHref="/package"
          backLabel="Back to packages"
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
        <LoaderCircle className="size-5 animate-spin text-teal-700" />
        Loading package...
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="space-y-5">
        <Link
          href={"/package" as Route}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="size-4" />
          Back to packages
        </Link>
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">
            {loadError ?? "This package could not be loaded."}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
        >
          Try again
        </button>
      </div>
    );
  }

  const medicineRefs = getPackageMedicineRefs(pkg);
  const medicineIds = getPackageMedicineIds(pkg);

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
        title={pkg.packageName}
        description={`${pkg.packageCode} · ${medicineIds.length} medicine${
          medicineIds.length === 1 ? "" : "s"
        }`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canManageStatus ? (
              <button
                type="button"
                onClick={() => setStatusDialogOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-950"
              >
                <Power className="size-4" />
                {pkg.isActive ? "Deactivate" : "Activate"}
              </button>
            ) : null}
            <Link
              href={`/package/${pkg._id}/edit` as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Pencil className="size-4" />
              Edit package
            </Link>
          </div>
        }
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-200">
            <Package className="size-5" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-950">
              Package details
            </h2>
            <p className="text-xs text-slate-500">
              Core information recorded for this package.
            </p>
          </div>
        </div>

        <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem icon={<Tag className="size-4" />} label="Package code">
            <span className="font-mono text-xs font-semibold">
              {pkg.packageCode}
            </span>
          </DetailItem>
          <DetailItem icon={<Tag className="size-4" />} label="Status">
            <StatusBadge active={pkg.isActive} />
          </DetailItem>
          <DetailItem
            icon={<CalendarDays className="size-4" />}
            label="Recorded on"
          >
            {formatDateTime(pkg.createdAt)}
          </DetailItem>
          <DetailItem
            icon={<Clock3 className="size-4" />}
            label="Last updated"
          >
            {formatDateTime(pkg.updatedAt ?? pkg.createdAt)}
          </DetailItem>
          <div className="sm:col-span-2 lg:col-span-3">
            <DetailItem
              icon={<Package className="size-4" />}
              label="Description"
            >
              {pkg.description ? (
                <span className="whitespace-pre-line font-normal text-slate-700">
                  {pkg.description}
                </span>
              ) : (
                <span className="font-normal text-slate-400">
                  No description provided.
                </span>
              )}
            </DetailItem>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 ring-1 ring-sky-200">
              <Pill className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-950">
                Medicines in this package
              </h2>
              <p className="text-xs text-slate-500">
                Active medicines grouped together under this package.
              </p>
            </div>
          </div>
          <span className="inline-flex w-fit items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {medicineIds.length} medicine
            {medicineIds.length === 1 ? "" : "s"}
          </span>
        </div>

        {medicineIds.length === 0 ? (
          <p className="p-5 text-sm text-slate-500 sm:p-6">
            No medicines are linked to this package yet. Edit the package to add
            at least one active medicine.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {medicineIds.map((medicineId, index) => {
              const medicine =
                medicineRefs.find((item) => item._id === medicineId) ?? null;

              return (
                <li
                  key={`${medicineId}-${index}`}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200">
                      <Pill className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-950">
                        {medicine?.medicineName ?? "Medicine details unavailable"}
                      </p>
                      {medicine ? (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-sky-200">
                            {medicine.medicineType}
                          </span>
                          <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700 ring-1 ring-violet-200">
                            {medicine.route}
                          </span>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1",
                              medicine.isAvailableInClinic
                                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                : "bg-slate-100 text-slate-600 ring-slate-200",
                            )}
                          >
                            <Stethoscope className="size-3" />
                            {medicine.isAvailableInClinic
                              ? "Available in clinic"
                              : "Not stocked in clinic"}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
                    {medicine ? (
                      <StatusBadge active={medicine.isActive} />
                    ) : null}
                    {canOpenMedicineDetail ? (
                      <Link
                        href={`/medicine/${medicineId}` as Route}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-950"
                      >
                        View medicine
                      </Link>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={statusDialogOpen}
        title={pkg.isActive ? "Deactivate package?" : "Activate package?"}
        description={
          pkg.isActive
            ? `${pkg.packageName} will be marked inactive and hidden from active package lists. Existing records keep their history.`
            : `${pkg.packageName} will be available again for prescriptions and billing.`
        }
        confirmLabel={pkg.isActive ? "Deactivate" : "Activate"}
        tone={pkg.isActive ? "danger" : "default"}
        loading={statusSaving}
        onConfirm={() => void handleStatusChange()}
        onClose={() => {
          if (!statusSaving) {
            setStatusDialogOpen(false);
          }
        }}
      />
    </div>
  );
}
