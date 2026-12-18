"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ChevronDown,
  Eye,
  Pill,
  Pencil,
  Plus,
  Power,
  Search,
  Stethoscope,
  Syringe,
  Tablets,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";

import {
  getMedicineOverview,
  getMedicinesList,
  updateMedicineStatus,
} from "../medicines.api";
import { useMedicinePermissions } from "../medicines.permissions";
import type {
  Medicine,
  MedicineOverview,
} from "../medicines.types";
import { getMedicineStockItem } from "../medicines.utils";
import { MEDICINE_TYPE_SUGGESTIONS } from "../medicines.validation";

type StatusFilter = "all" | "active" | "inactive";
type ClinicFilter = "all" | "in-clinic" | "not-in-clinic";

const PAGE_LIMIT = 10;

export function MedicinesView() {
  const {
    canViewCards,
    canViewTable,
    canViewList,
    canCreate,
    canManageStatus,
    canManageActions,
  } = useMedicinePermissions();

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [overview, setOverview] = useState<MedicineOverview | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMedicines, setTotalMedicines] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [clinicFilter, setClinicFilter] = useState<ClinicFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [statusTarget, setStatusTarget] = useState<Medicine | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);

  const loadMedicines = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getMedicinesList({
        page,
        limit: PAGE_LIMIT,
        search: search.trim() || undefined,
        medicineType: typeFilter !== "all" ? typeFilter : undefined,
        isAvailableInClinic:
          clinicFilter === "all"
            ? undefined
            : clinicFilter === "in-clinic",
        isActive:
          statusFilter === "all" ? undefined : statusFilter === "active",
      });

      setMedicines(result.medicines);
      setTotalPages(result.pagination.totalPages || 1);
      setTotalMedicines(result.pagination.totalItems);
      setError(null);
    } catch (reason) {
      setMedicines([]);
      setError(
        isForbiddenError(reason)
          ? "Your role does not include access to view medicines."
          : getApiErrorMessage(reason),
      );
    } finally {
      setLoading(false);
    }
  }, [clinicFilter, page, search, statusFilter, typeFilter]);

  const loadOverview = useCallback(async () => {
    if (!canViewCards) return;

    try {
      setOverview(await getMedicineOverview());
    } catch {
      setOverview(null);
    }
  }, [canViewCards]);

  useEffect(() => {
    if (!canViewList) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data on filter/page changes.
    void loadMedicines();
  }, [canViewList, loadMedicines]);

  useEffect(() => {
    if (!canViewCards) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads medicine totals when the page opens.
    void loadOverview();
  }, [canViewCards, loadOverview]);

  const hasFilters =
    search.trim().length > 0 ||
    typeFilter !== "all" ||
    clinicFilter !== "all" ||
    statusFilter !== "all";
  const showActions = canManageActions || canManageStatus;

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput);
  }

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setTypeFilter("all");
    setClinicFilter("all");
    setStatusFilter("all");
    setPage(1);
  }

  async function handleStatusChange() {
    if (!statusTarget) return;

    setStatusSaving(true);
    try {
      await updateMedicineStatus(statusTarget._id, !statusTarget.isActive);
      setStatusTarget(null);
      await Promise.all([loadMedicines(), loadOverview()]);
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
          eyebrow="Formulary"
          title="Medicine management"
          description="Manage the clinic medicine list and link medicines to stock items."
        />
        <AccessDeniedCard
          title="Medicines are not enabled for your role"
          description="Your role does not include the component permission required to view medicines."
          backHref="/dashboard"
          backLabel="Back to dashboard"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Formulary"
        title="Medicine management"
        description="Maintain the clinic formulary and link medicines kept in clinic to their stock items."
        actions={
          canCreate ? (
            <Link
              href={"/medicine/new" as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="size-4" />
              Add medicine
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
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Total medicines
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">
                  {overview.totalMedicines}
                </p>
              </div>
              <span className="rounded-xl bg-slate-100 p-3 text-slate-600">
                <Pill className="size-5" />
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
                  {overview.activeMedicines}
                </p>
              </div>
              <span className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                <Tablets className="size-5" />
              </span>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  In clinic
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">
                  {overview.inClinicMedicines}
                </p>
              </div>
              <span className="rounded-xl bg-sky-50 p-3 text-sky-700">
                <Stethoscope className="size-5" />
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
                  {overview.inactiveMedicines}
                </p>
              </div>
              <span className="rounded-xl bg-slate-100 p-3 text-slate-500">
                <Syringe className="size-5" />
              </span>
            </div>
          </div>
        </section>
      ) : null}

      {canViewTable ? (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row md:items-center">
            <form
              onSubmit={handleSearchSubmit}
              className="relative w-full shrink-0 md:w-44 lg:w-56 xl:w-64"
            >
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search medicines"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              />
            </form>

            <div className="grid min-w-0 flex-1 grid-cols-3 gap-2">
              <div className="relative min-w-0">
                <select
                  value={typeFilter}
                  onChange={(event) => {
                    setTypeFilter(event.target.value);
                    setPage(1);
                  }}
                  className="h-10 w-full min-w-0 appearance-none truncate rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                  aria-label="Filter by medicine type"
                >
                  <option value="all">All types</option>
                  {MEDICINE_TYPE_SUGGESTIONS.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"
                />
              </div>

              <div className="relative min-w-0">
                <select
                  value={clinicFilter}
                  onChange={(event) => {
                    setClinicFilter(event.target.value as ClinicFilter);
                    setPage(1);
                  }}
                  className="h-10 w-full min-w-0 appearance-none truncate rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                  aria-label="Filter by clinic availability"
                >
                  <option value="all">All availability</option>
                  <option value="in-clinic">Available in clinic</option>
                  <option value="not-in-clinic">Not stocked in clinic</option>
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400"
                />
              </div>

              <div className="relative min-w-0">
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value as StatusFilter);
                    setPage(1);
                  }}
                  className="h-10 w-full min-w-0 appearance-none truncate rounded-xl border border-slate-200 bg-white pl-3 pr-8 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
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
          </div>

          {loading && medicines.length === 0 ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-16 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : medicines.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<Pill className="size-6" />}
                title={
                  hasFilters
                    ? "No medicines match these filters"
                    : "No medicines yet"
                }
                description={
                  hasFilters
                    ? "Try a different name, type, availability, or status."
                    : "Add the first medicine and link it to a stock item when the clinic keeps it in inventory."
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
                      href={"/medicine/new" as Route}
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      <Plus className="size-4" />
                      Add medicine
                    </Link>
                  ) : null
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                    <th className="px-5 py-3">Medicine</th>
                    <th className="px-5 py-3">Route</th>
                    <th className="px-5 py-3">Clinic stock</th>
                    <th className="px-5 py-3">Status</th>
                    {showActions ? (
                      <th className="px-5 py-3 text-right">Actions</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {medicines.map((medicine) => {
                    const stockItem = getMedicineStockItem(medicine);

                    return (
                      <tr
                        key={medicine._id}
                        className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200">
                              <Pill className="size-4.5" />
                            </span>
                            <div className="min-w-0">
                              {canManageActions ? (
                                <Link
                                  href={`/medicine/${medicine._id}` as Route}
                                  className="block truncate text-sm font-semibold text-slate-900 hover:text-teal-700"
                                >
                                  {medicine.medicineName}
                                </Link>
                              ) : (
                                <p className="truncate text-sm font-semibold text-slate-900">
                                  {medicine.medicineName}
                                </p>
                              )}
                              <span className="mt-0.5 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                                {medicine.medicineType}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm font-medium text-slate-700">
                          {medicine.route}
                        </td>
                        <td className="px-5 py-4">
                          {medicine.isAvailableInClinic ? (
                            stockItem ? (
                              <div className="min-w-0">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                                  <Stethoscope className="size-3" />
                                  In clinic
                                </span>
                                <p className="mt-1 truncate text-sm font-medium text-slate-800">
                                  {stockItem.itemName}
                                </p>
                                <span className="mt-0.5 inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                                  {stockItem.itemCode}
                                </span>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
                                In clinic · stock link unavailable
                              </span>
                            )
                          ) : (
                            <span className="text-sm text-slate-500">
                              Not stocked in clinic
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge active={medicine.isActive} />
                        </td>
                        {showActions ? (
                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-1">
                              {canManageActions ? (
                                <>
                                  <Link
                                    href={`/medicine/${medicine._id}` as Route}
                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                    aria-label={`View ${medicine.medicineName}`}
                                    title="View medicine"
                                  >
                                    <Eye className="size-4" />
                                  </Link>
                                  <Link
                                    href={
                                      `/medicine/${medicine._id}/edit` as Route
                                    }
                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                    aria-label={`Edit ${medicine.medicineName}`}
                                    title="Edit medicine"
                                  >
                                    <Pencil className="size-4" />
                                  </Link>
                                </>
                              ) : null}
                              {canManageStatus ? (
                                <button
                                  type="button"
                                  onClick={() => setStatusTarget(medicine)}
                                  className={cn(
                                    "rounded-lg p-2 transition",
                                    medicine.isActive
                                      ? "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                      : "text-rose-600 hover:bg-rose-50 hover:text-rose-700",
                                  )}
                                  aria-label={
                                    medicine.isActive
                                      ? `Deactivate ${medicine.medicineName}`
                                      : `Activate ${medicine.medicineName}`
                                  }
                                  title={
                                    medicine.isActive
                                      ? "Deactivate medicine"
                                      : "Activate medicine"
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

          {medicines.length > 0 ? (
            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Showing page {page} of {totalPages} ({totalMedicines} result
                {totalMedicines === 1 ? "" : "s"})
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
          statusTarget?.isActive
            ? "Deactivate medicine?"
            : "Activate medicine?"
        }
        description={
          statusTarget?.isActive
            ? `${statusTarget.medicineName} will be marked inactive and hidden from active medicine lists. Existing records keep their history.`
            : `${statusTarget?.medicineName ?? "This medicine"} will be available again for prescriptions and packages.`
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
