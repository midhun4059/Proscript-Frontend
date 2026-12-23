"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  CalendarDays,
  ChevronDown,
  Clock3,
  Eye,
  FileCheck2,
  FileText,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";

import {
  deletePrescription,
  getPrescriptions,
  getPrescriptionsOverview,
} from "../prescriptions.api";
import { usePrescriptionPermissions } from "../prescriptions.permissions";
import type {
  Prescription,
  PrescriptionOverview,
  PrescriptionStatus,
} from "../prescriptions.types";
import {
  formatFollowUpStatus,
  formatPrescriptionDate,
  formatPrescriptionStatus,
  getFollowUpStatusBadgeClasses,
  getPrescriptionDoctorMeta,
  getPrescriptionDoctorName,
  getPrescriptionFollowUp,
  getPrescriptionPatientMeta,
  getPrescriptionPatientName,
  getPrescriptionPublicId,
  getPrescriptionStatusBadgeClasses,
  getPrescriptionStatusDotClasses,
} from "../prescriptions.utils";

type StatusFilter = "all" | PrescriptionStatus;

const PAGE_LIMIT = 10;

type SummaryCardProps = {
  label: string;
  value: number;
  icon: ReactNode;
  iconClassName: string;
};

function SummaryCard({
  label,
  value,
  icon,
  iconClassName,
}: SummaryCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
        </div>
        <span className={cn("rounded-xl p-3", iconClassName)}>{icon}</span>
      </div>
    </div>
  );
}

export function PrescriptionsView() {
  const {
    canViewCards,
    canViewTable,
    canViewList,
    canViewDetail,
    canEdit,
    canDelete,
  } = usePrescriptionPermissions();

  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [overview, setOverview] = useState<PrescriptionOverview | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPrescriptions, setTotalPrescriptions] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [deleteTarget, setDeleteTarget] = useState<Prescription | null>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);

  const loadPrescriptions = useCallback(async () => {
    setLoading(true);

    try {
      const result = await getPrescriptions({
        page,
        limit: PAGE_LIMIT,
        search: search.trim() || undefined,
        prescriptionStatus:
          statusFilter === "all" ? undefined : statusFilter,
      });

      setPrescriptions(result.prescriptions);
      setTotalPages(result.pagination.totalPages || 1);
      setTotalPrescriptions(result.pagination.totalPrescriptions);
      setError(null);
    } catch (reason) {
      setPrescriptions([]);
      setError(
        isForbiddenError(reason)
          ? "Your role does not include access to view prescriptions."
          : getApiErrorMessage(reason),
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  const loadOverview = useCallback(async () => {
    if (!canViewCards) {
      return;
    }

    try {
      setOverview(await getPrescriptionsOverview());
    } catch {
      setOverview(null);
    }
  }, [canViewCards]);

  useEffect(() => {
    if (!canViewTable) {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data on filter/page changes.
    void loadPrescriptions();
  }, [canViewTable, loadPrescriptions]);

  useEffect(() => {
    if (!canViewCards) {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads prescription totals when the page opens.
    void loadOverview();
  }, [canViewCards, loadOverview]);

  const hasFilters = search.trim().length > 0 || statusFilter !== "all";
  const showActions = canViewDetail || canEdit;

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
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

  async function handleDelete() {
    if (!deleteTarget) {
      return;
    }

    const publicId = getPrescriptionPublicId(deleteTarget);

    if (!publicId) {
      setDeleteTarget(null);
      return;
    }

    setDeleteSaving(true);

    try {
      await deletePrescription(publicId);
      setDeleteTarget(null);

      if (prescriptions.length === 1 && page > 1) {
        setPage((current) => current - 1);
        void loadOverview();
      } else {
        await Promise.all([loadPrescriptions(), loadOverview()]);
      }
    } catch {
      // API client toasts backend message.
    } finally {
      setDeleteSaving(false);
    }
  }

  if (!canViewList) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Prescription management"
          title="Prescriptions"
          description="Review prescriptions issued to patients, their medications, and scheduled follow-ups."
        />
        <AccessDeniedCard
          title="Prescription management is not enabled for your role"
          description="Your role does not include the component permission required to view prescriptions."
          backHref="/dashboard"
          backLabel="Back to dashboard"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Prescription management"
        title="Prescriptions"
        description="Review prescriptions issued to patients, their medications, and scheduled follow-ups."
      />

      {canViewCards && overview ? (
        <section className="grid gap-4 sm:grid-cols-3">
          <SummaryCard
            label="Total prescriptions"
            value={overview.totalPrescriptions}
            icon={<FileText className="size-5" />}
            iconClassName="bg-slate-100 text-slate-600"
          />
          <SummaryCard
            label="Draft"
            value={overview.draftPrescriptions}
            icon={<Clock3 className="size-5" />}
            iconClassName="bg-amber-50 text-amber-700"
          />
          <SummaryCard
            label="Finalized"
            value={overview.finalizedPrescriptions}
            icon={<FileCheck2 className="size-5" />}
            iconClassName="bg-emerald-50 text-emerald-700"
          />
        </section>
      ) : null}

      {canViewTable ? (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by patient, doctor, diagnosis, or status"
                aria-label="Search prescriptions"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              />
            </form>

            <div className="relative">
              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as StatusFilter);
                  setPage(1);
                }}
                className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 sm:w-44"
                aria-label="Filter by prescription status"
              >
                <option value="all">All statuses</option>
                <option value="draft">Draft</option>
                <option value="finalized">Finalized</option>
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              />
            </div>
          </div>

          {loading && prescriptions.length === 0 ? (
            <div
              className="space-y-3 p-5"
              aria-busy="true"
              aria-live="polite"
            >
              <span className="sr-only">Loading prescriptions...</span>
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-14 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : error ? (
            <div className="p-5">
              <div
                role="alert"
                className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 px-6 py-12 text-center"
              >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                  <AlertCircle className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-950">
                  Unable to load prescriptions
                </h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-rose-700">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => void loadPrescriptions()}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                >
                  Try again
                </button>
              </div>
            </div>
          ) : prescriptions.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<FileText className="size-6" />}
                title={
                  hasFilters
                    ? "No prescriptions match these filters"
                    : "No prescriptions yet"
                }
                description={
                  hasFilters
                    ? "Try a different search term or prescription status."
                    : "Prescriptions created for patients will appear here with their medications and follow-up details."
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
                  ) : null
                }
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[960px] text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      <th className="w-20 px-5 py-3">No</th>
                      <th className="px-5 py-3">Patient</th>
                      <th className="px-5 py-3">Doctor</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Follow-up</th>
                      {showActions ? (
                        <th className="px-5 py-3 text-right">Actions</th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody>
                    {prescriptions.map((prescription, index) => {
                      const publicId = getPrescriptionPublicId(prescription);
                      const patientName =
                        getPrescriptionPatientName(prescription);
                      const patientMeta =
                        getPrescriptionPatientMeta(prescription);
                      const doctorName =
                        getPrescriptionDoctorName(prescription);
                      const doctorMeta =
                        getPrescriptionDoctorMeta(prescription);
                      const followUp = getPrescriptionFollowUp(prescription);
                      const rowNumber =
                        (page - 1) * PAGE_LIMIT + index + 1;

                      return (
                        <tr
                          key={publicId ?? prescription._id}
                          className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60"
                        >
                          <td className="px-5 py-4 text-sm font-semibold text-slate-500">
                            {rowNumber}
                          </td>

                          <td className="px-5 py-4">
                            <div className="min-w-0">
                              <p
                                title={patientName}
                                className="max-w-[220px] truncate text-sm font-semibold text-slate-900"
                              >
                                {patientName}
                              </p>
                              <p className="mt-0.5 max-w-[220px] truncate text-xs text-slate-500">
                                {patientMeta || "No patient details"}
                              </p>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="min-w-0">
                              <p
                                title={doctorName}
                                className="max-w-[220px] truncate text-sm font-semibold text-slate-900"
                              >
                                {doctorName}
                              </p>
                              <p className="mt-0.5 max-w-[220px] truncate text-xs text-slate-500">
                                {doctorMeta || "No doctor details"}
                              </p>
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                                getPrescriptionStatusBadgeClasses(
                                  prescription.prescriptionStatus,
                                ),
                              )}
                            >
                              <span
                                aria-hidden="true"
                                className={cn(
                                  "size-1.5 rounded-full",
                                  getPrescriptionStatusDotClasses(
                                    prescription.prescriptionStatus,
                                  ),
                                )}
                              />
                              {formatPrescriptionStatus(
                                prescription.prescriptionStatus,
                              )}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            {followUp ? (
                              <div className="space-y-1">
                                <p className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
                                  <CalendarDays
                                    className="size-3.5 shrink-0 text-slate-400"
                                    aria-hidden="true"
                                  />
                                  {formatPrescriptionDate(
                                    followUp.followUpDate,
                                  )}
                                </p>
                                <span
                                  className={cn(
                                    "inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                    getFollowUpStatusBadgeClasses(
                                      followUp.followUpStatus,
                                    ),
                                  )}
                                >
                                  {formatFollowUpStatus(
                                    followUp.followUpStatus,
                                  )}
                                </span>
                              </div>
                            ) : (
                              <span className="text-sm text-slate-400">
                                No follow-up
                              </span>
                            )}
                          </td>

                          {showActions ? (
                            <td className="px-5 py-4">
                              {publicId ? (
                                <div className="flex items-center justify-end gap-1">
                                  {canViewDetail ? (
                                    <Link
                                      href={
                                        `/prescription/${encodeURIComponent(publicId)}` as Route
                                      }
                                      prefetch={false}
                                      aria-label={`View prescription for ${patientName}`}
                                      title="View prescription"
                                      className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                    >
                                      <Eye
                                        className="size-4"
                                        aria-hidden="true"
                                      />
                                    </Link>
                                  ) : null}
                                  {canEdit ? (
                                    <Link
                                      href={
                                        `/prescription/${encodeURIComponent(publicId)}/edit` as Route
                                      }
                                      prefetch={false}
                                      aria-label={`Edit prescription for ${patientName}`}
                                      title="Edit prescription"
                                      className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                    >
                                      <Pencil
                                        className="size-4"
                                        aria-hidden="true"
                                      />
                                    </Link>
                                  ) : null}
                                  {canDelete ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDeleteTarget(prescription)
                                      }
                                      aria-label={`Delete prescription for ${patientName}`}
                                      title="Delete prescription"
                                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                    >
                                      <Trash2
                                        className="size-4"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  ) : null}
                                </div>
                              ) : (
                                <span className="block text-right text-sm text-slate-300">
                                  —
                                </span>
                              )}
                            </td>
                          ) : null}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">
                  Showing page {page} of {totalPages} ({totalPrescriptions}{" "}
                  result{totalPrescriptions === 1 ? "" : "s"})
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
            </>
          )}
        </section>
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete prescription?"
        description={
          deleteTarget
            ? `The prescription for ${getPrescriptionPatientName(deleteTarget)} will be removed from the prescription list. This is a soft delete and also removes its active follow-up.`
            : "This prescription will be removed."
        }
        confirmLabel="Delete prescription"
        tone="danger"
        loading={deleteSaving}
        onConfirm={() => void handleDelete()}
        onClose={() => {
          if (!deleteSaving) {
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
}
