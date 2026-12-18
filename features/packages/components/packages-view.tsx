"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Eye,
  Package,
  Pencil,
  Plus,
  Power,
  Search,
  ChevronDown,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";

import {
  getPackageOverview,
  getPackagesList,
  updatePackageStatus,
} from "../packages.api";
import { usePackagePermissions } from "../packages.permissions";
import type {
  MedicinePackage,
  PackageOverview,
} from "../packages.types";
import { getPackageMedicineRefs } from "../packages.utils";

type StatusFilter = "all" | "active" | "inactive";

const PAGE_LIMIT = 10;

export function PackagesView() {
  const {
    canViewTable,
    canViewCards,
    canViewList,
    canCreate,
    canManageStatus,
    canManageActions,
  } = usePackagePermissions();

  const [packages, setPackages] = useState<MedicinePackage[]>([]);
  const [overview, setOverview] = useState<PackageOverview | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPackages, setTotalPackages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [statusTarget, setStatusTarget] = useState<MedicinePackage | null>(
    null,
  );
  const [statusSaving, setStatusSaving] = useState(false);

  const loadPackages = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getPackagesList({
        page,
        limit: PAGE_LIMIT,
        search: search.trim() || undefined,
        isActive:
          statusFilter === "all" ? undefined : statusFilter === "active",
      });

      setPackages(result.packages);
      setTotalPages(result.pagination.totalPages || 1);
      setTotalPackages(result.pagination.totalItems);
      setError(null);
    } catch (reason) {
      setPackages([]);
      setError(
        isForbiddenError(reason)
          ? "Your role does not include access to view packages."
          : getApiErrorMessage(reason),
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  const loadOverview = useCallback(async () => {
    if (!canViewCards) return;

    try {
      setOverview(await getPackageOverview());
    } catch {
      setOverview(null);
    }
  }, [canViewCards]);

  useEffect(() => {
    if (!canViewList) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data on filter/page changes.
    void loadPackages();
  }, [canViewList, loadPackages]);

  useEffect(() => {
    if (!canViewCards) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads package totals when the page opens.
    void loadOverview();
  }, [canViewCards, loadOverview]);

  const hasFilters = search.trim().length > 0 || statusFilter !== "all";
  const showActions = canManageActions || canManageStatus;

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput);
  }

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setStatusFilter("all");
    setPage(1);
  }

  async function handleStatusChange() {
    if (!statusTarget) return;

    setStatusSaving(true);
    try {
      await updatePackageStatus(statusTarget._id, !statusTarget.isActive);
      setStatusTarget(null);
      await Promise.all([loadPackages(), loadOverview()]);
    } catch {
      // The API client surfaces the backend message as a toast.
    } finally {
      setStatusSaving(false);
    }
  }

  if (!canViewList) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Packages"
          title="Package management"
          description="Group medicines into packages and manage their status."
        />
        <AccessDeniedCard
          title="Packages are not enabled for your role"
          description="Your role does not include the component permission required to view packages."
          backHref="/dashboard"
          backLabel="Back to dashboard"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Packages"
        title="Package management"
        description="Group medicines into packages for prescriptions and billing."
        actions={
          canCreate ? (
            <Link
              href={"/package/new" as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="size-4" />
              Add package
            </Link>
          ) : null
        }
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">{error}</div>
        </div>
      ) : null}

      {canViewCards && overview ? (
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Total packages
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">
                  {overview.totalPackages}
                </p>
              </div>
              <span className="rounded-xl bg-slate-100 p-3 text-slate-600">
                <Package className="size-5" />
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Active
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">
                  {overview.activePackages}
                </p>
              </div>
              <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                <CheckCircle2 className="size-5" />
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Inactive
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">
                  {overview.inactivePackages}
                </p>
              </div>
              <span className="rounded-xl bg-slate-100 p-3 text-slate-500">
                <Archive className="size-5" />
              </span>
            </div>
          </div>
        </section>
      ) : null}

      {canViewTable ? (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
            <form onSubmit={handleSearchSubmit} className="relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search packages by name or code"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              />
            </form>

            <div className="relative min-w-0 sm:w-44 sm:shrink-0">
              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as StatusFilter);
                  setPage(1);
                }}
                className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                aria-label="Filter by status"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"
              />
            </div>
          </div>

          {loading && packages.length === 0 ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-16 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : packages.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<Package className="size-6" />}
                title={
                  hasFilters
                    ? "No packages match these filters"
                    : "No packages yet"
                }
                description={
                  hasFilters
                    ? "Try a different package name, code, or status."
                    : "Create the first package and group the medicines that belong together."
                }
                action={
                  hasFilters ? (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                    >
                      Clear filters
                    </button>
                  ) : canCreate ? (
                    <Link
                      href={"/package/new" as Route}
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      <Plus className="size-4" />
                      Add package
                    </Link>
                  ) : null
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                    <th className="px-5 py-3">Package</th>
                    <th className="px-5 py-3">Medicines</th>
                    <th className="px-5 py-3">Description</th>
                    <th className="px-5 py-3">Status</th>
                    {showActions ? (
                      <th className="px-5 py-3 text-right">Actions</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {packages.map((pkg) => {
                    const medicines = getPackageMedicineRefs(pkg);
                    const preview = medicines.slice(0, 2);
                    const remaining = medicines.length - preview.length;

                    return (
                      <tr
                        key={pkg._id}
                        className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-200">
                              <Package className="size-4.5" />
                            </span>
                            <div className="min-w-0">
                              {canManageActions ? (
                                <Link
                                  href={`/package/${pkg._id}` as Route}
                                  className="block truncate text-sm font-semibold text-slate-900 hover:text-teal-700"
                                >
                                  {pkg.packageName}
                                </Link>
                              ) : (
                                <p className="truncate text-sm font-semibold text-slate-900">
                                  {pkg.packageName}
                                </p>
                              )}
                              <span className="mt-0.5 inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                                {pkg.packageCode}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm font-semibold text-slate-800">
                            {medicines.length} medicine
                            {medicines.length === 1 ? "" : "s"}
                          </p>
                          {preview.length > 0 ? (
                            <p className="mt-1 max-w-[240px] truncate text-xs text-slate-500">
                              {preview
                                .map((medicine) => medicine.medicineName)
                                .join(", ")}
                              {remaining > 0 ? ` +${remaining} more` : ""}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-5 py-4">
                          <p className="max-w-[240px] truncate text-sm text-slate-600">
                            {pkg.description || "—"}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge active={pkg.isActive} />
                        </td>
                        {showActions ? (
                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-1">
                              {canManageActions ? (
                                <>
                                  <Link
                                    href={`/package/${pkg._id}` as Route}
                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                    aria-label={`View ${pkg.packageName}`}
                                    title="View package"
                                  >
                                    <Eye className="size-4" />
                                  </Link>
                                  <Link
                                    href={
                                      `/package/${pkg._id}/edit` as Route
                                    }
                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                    aria-label={`Edit ${pkg.packageName}`}
                                    title="Edit package"
                                  >
                                    <Pencil className="size-4" />
                                  </Link>
                                </>
                              ) : null}
                              {canManageStatus ? (
                                <button
                                  type="button"
                                  onClick={() => setStatusTarget(pkg)}
                                  className={cn(
                                    "rounded-lg p-2 transition",
                                    pkg.isActive
                                      ? "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                      : "text-rose-600 hover:bg-rose-50 hover:text-rose-700",
                                  )}
                                  aria-label={
                                    pkg.isActive
                                      ? `Deactivate ${pkg.packageName}`
                                      : `Activate ${pkg.packageName}`
                                  }
                                  title={
                                    pkg.isActive
                                      ? "Deactivate package"
                                      : "Activate package"
                                  }
                                >
                                  <Power className="size-4" />
                                </button>
                              ) : null}
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {packages.length > 0 ? (
            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Showing page {page} of {totalPages} ({totalPackages} result
                {totalPackages === 1 ? "" : "s"})
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPage((current) => Math.max(1, current - 1))
                  }
                  disabled={page <= 1 || loading}
                  className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                  disabled={page >= totalPages || loading}
                  className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      <ConfirmDialog
        open={statusTarget !== null}
        title={
          statusTarget?.isActive ? "Deactivate package?" : "Activate package?"
        }
        description={
          statusTarget?.isActive
            ? `${statusTarget.packageName} will be marked inactive and hidden from active package lists. Existing records keep their history.`
            : `${statusTarget?.packageName ?? "This package"} will be available again for prescriptions and billing.`
        }
        confirmLabel={statusTarget?.isActive ? "Deactivate" : "Activate"}
        tone={statusTarget?.isActive ? "danger" : "default"}
        loading={statusSaving}
        onConfirm={() => void handleStatusChange()}
        onClose={() => {
          if (!statusSaving) {
            setStatusTarget(null);
          }
        }}
      />
    </div>
  );
}
