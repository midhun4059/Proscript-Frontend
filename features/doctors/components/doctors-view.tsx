"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ChevronDown,
  Plus,
  Search,
  Stethoscope,
  UserCheck,
  UserX,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";

import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";

import { getDoctors, updateDoctorStatus } from "../doctors.api";
import type { Doctor, DoctorSummary } from "../doctors.types";
import { getDoctorPublicId, getDoctorUserName } from "../doctors.utils";
import { DoctorCard, DoctorCardSkeleton } from "./doctor-card";

type StatusFilter = "all" | "active" | "inactive";

const PAGE_LIMIT = 10;
const SKELETON_CARD_COUNT = 6;

export function DoctorsView() {
  const canViewCards = useHasComponentPermission("doctor_management", "doctor_cards");
  const canViewTable = useHasComponentPermission("doctor_management", "doctor_table");
  const canViewList = canViewCards || canViewTable;
  const canViewDetail = useHasComponentPermission("doctor_management", "doctor_view");
  const canEdit = useHasComponentPermission("doctor_management", "doctor_edit");
  const canManageStatus = useHasComponentPermission("doctor_management", "doctor_status");

  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [summary, setSummary] = useState<DoctorSummary>({
    totalDoctors: 0,
    activeDoctors: 0,
    inactiveDoctors: 0,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalDoctors, setTotalDoctors] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [statusTarget, setStatusTarget] = useState<Doctor | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);

  const loadDoctors = useCallback(async () => {
    setLoading(true);

    try {
      const result = await getDoctors({
        page,
        limit: PAGE_LIMIT,
        search: search.trim() || undefined,
        isActive:
          statusFilter === "all" ? undefined : statusFilter === "active",
      });

      setDoctors(result.doctors);
      setTotalPages(result.pagination.totalPages || 1);
      setTotalDoctors(result.pagination.totalDoctors);
      if (result.summary) {
        setSummary(result.summary);
      } else {
        setSummary((current) => ({
          ...current,
          totalDoctors: result.pagination.totalDoctors,
        }));
      }
      setError(null);
    } catch (reason) {
      setDoctors([]);
      setError(
        isForbiddenError(reason)
          ? "Your role does not include access to view doctors."
          : getApiErrorMessage(reason),
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    if (!canViewList) {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data on filter/page changes.
    void loadDoctors();
  }, [canViewList, loadDoctors]);

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput);
  }

  async function handleStatusChange() {
    if (!statusTarget) return;
    setStatusSaving(true);
    try {
      await updateDoctorStatus(getDoctorPublicId(statusTarget), !statusTarget.isActive);
      setStatusTarget(null);
      await loadDoctors();
    } catch {
      // API client toasts backend message.
    } finally {
      setStatusSaving(false);
    }
  }

  if (!canViewList) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Doctor management"
          title="Doctors"
          description="Manage doctor profiles linked to user accounts."
        />
        <AccessDeniedCard
          title="Doctor management is not enabled for your role"
          description="Your role does not include the component permission required to view doctors."
          backHref="/dashboard"
          backLabel="Back to dashboard"
        />
      </div>
    );
  }

  const hasFilters = search.trim().length > 0 || statusFilter !== "all";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Doctor management"
        title="Doctors"
        description="Create and manage doctor profiles linked to user accounts."
        actions={
          canEdit ? (
            <Link
              href={"/doctors/new" as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="size-4" />
              Add doctor
            </Link>
          ) : null
        }
      />

      {error && !canViewTable ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">{error}</div>
        </div>
      ) : null}

      {canViewCards ? (
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">
                  Total doctors
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">
                  {summary.totalDoctors}
                </p>
              </div>
              <span className="rounded-xl bg-slate-100 p-3 text-slate-600">
                <Stethoscope className="size-5" />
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
                  {summary.activeDoctors}
                </p>
              </div>
              <span className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                <UserCheck className="size-5" />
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
                  {summary.inactiveDoctors}
                </p>
              </div>
              <span className="rounded-xl bg-rose-50 p-3 text-rose-600">
                <UserX className="size-5" />
              </span>
            </div>
          </div>
        </section>
      ) : null}

      {canViewTable ? (
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <form onSubmit={handleSearchSubmit} className="relative flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search by name, registration, qualification, specialization, or phone"
                  aria-label="Search doctors"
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
                  className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-3.5 pr-10 text-sm text-slate-700 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 sm:w-auto"
                  aria-label="Filter by status"
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div aria-busy="true" aria-live="polite">
              <span className="sr-only">Loading practitioners...</span>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 xl:gap-6">
                {Array.from({ length: SKELETON_CARD_COUNT }).map((_, index) => (
                  <DoctorCardSkeleton key={index} />
                ))}
              </div>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 px-6 py-12 text-center"
            >
              <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                <AlertCircle className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-slate-950">
                Unable to load practitioners
              </h3>
              <p className="mt-2 max-w-md text-sm leading-6 text-rose-700">{error}</p>
              <button
                type="button"
                onClick={() => void loadDoctors()}
                className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
              >
                Try again
              </button>
            </div>
          ) : doctors.length === 0 ? (
            <EmptyState
              icon={<Stethoscope className="size-6" />}
              title="No practitioners found"
              description={
                hasFilters
                  ? "Try a different search term or status to find practitioners."
                  : "Add a practitioner profile linked to a user account to get started."
              }
              action={
                hasFilters ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      setSearch("");
                      setStatusFilter("all");
                      setPage(1);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                  >
                    Clear filters
                  </button>
                ) : canEdit ? (
                  <Link
                    href={"/doctors/new" as Route}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Plus className="size-4" />
                    Add doctor
                  </Link>
                ) : null
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 xl:gap-6">
                {doctors.map((doctor) => (
                  <DoctorCard
                    key={doctor._id}
                    doctor={doctor}
                    canViewDetail={canViewDetail}
                    canEdit={canEdit}
                    canManageStatus={canManageStatus}
                    onToggleStatus={setStatusTarget}
                  />
                ))}
              </div>

              <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <p className="text-xs text-slate-500">
                  Showing page {page} of {totalPages} ({totalDoctors} result
                  {totalDoctors === 1 ? "" : "s"})
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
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
        open={statusTarget !== null}
        title={statusTarget?.isActive ? "Deactivate doctor?" : "Activate doctor?"}
        description={
          statusTarget?.isActive
            ? `${getDoctorUserName(statusTarget)} will be marked inactive.`
            : `${statusTarget ? getDoctorUserName(statusTarget) : "This doctor"} will be marked active again.`
        }
        confirmLabel={statusTarget?.isActive ? "Deactivate" : "Activate"}
        tone={statusTarget?.isActive ? "danger" : "default"}
        loading={statusSaving}
        onConfirm={() => void handleStatusChange()}
        onClose={() => {
          if (!statusSaving) setStatusTarget(null);
        }}
      />
    </div>
  );
}
