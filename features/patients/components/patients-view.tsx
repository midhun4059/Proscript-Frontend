"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ChevronDown,
  Eye,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";

import { deletePatient, getPatients, updatePatientStatus } from "../patients.api";
import type { Patient, PatientSummary } from "../patients.types";
import { formatDiagnosis, getPatientAge, getPatientPublicId } from "../patients.utils";

type StatusFilter = "all" | "active" | "inactive";

const PAGE_LIMIT = 10;

export function PatientsView() {
  const canViewCards = useHasComponentPermission("patient_management", "patient_cards");
  const canViewTable = useHasComponentPermission("patient_management", "patient_table");
  const canViewList = canViewCards || canViewTable;
  const canViewDetail = useHasComponentPermission("patient_management", "view_patient");
  const canEdit = useHasComponentPermission("patient_management", "edit_patient");
  const canManageStatus = useHasComponentPermission("patient_management", "patient_status");
  const showActions = canViewDetail || canEdit || canManageStatus;

  const [patients, setPatients] = useState<Patient[]>([]);
  const [summary, setSummary] = useState<PatientSummary>({
    totalPatients: 0,
    activePatients: 0,
    inactivePatients: 0,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPatients, setTotalPatients] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [statusTarget, setStatusTarget] = useState<Patient | null>(null);
  const [statusSaving, setStatusSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);

  const loadPatients = useCallback(async () => {
    setLoading(true);

    try {
      const result = await getPatients({
        page,
        limit: PAGE_LIMIT,
        search: search.trim() || undefined,
        isActive:
          statusFilter === "all" ? undefined : statusFilter === "active",
      });

      setPatients(result.patients);
      setTotalPages(result.pagination.totalPages || 1);
      setTotalPatients(result.pagination.totalPatients);
      if (result.summary) {
        setSummary(result.summary);
      } else {
        // Fallback if backend summary is unavailable.
        setSummary((current) => ({
          ...current,
          totalPatients: result.pagination.totalPatients,
        }));
      }
      setError(null);
    } catch (reason) {
      setPatients([]);
      setError(
        isForbiddenError(reason)
          ? "Your role does not include access to view patients."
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
    void loadPatients();
  }, [canViewList, loadPatients]);

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput);
  }

  async function handleStatusChange() {
    if (!statusTarget) return;
    setStatusSaving(true);
    try {
      await updatePatientStatus(
        getPatientPublicId(statusTarget),
        !statusTarget.isActive,
      );
      setStatusTarget(null);
      await loadPatients();
    } catch {
      // API client toasts backend message.
    } finally {
      setStatusSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleteSaving(true);
    try {
      await deletePatient(getPatientPublicId(deleteTarget));
      setDeleteTarget(null);
      // If last item on page deleted, step back a page when possible.
      if (patients.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await loadPatients();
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
          eyebrow="Patient care"
          title="Patient management"
          description="Register patients, review details, and manage active records."
        />
        <AccessDeniedCard
          title="Patient management is not enabled for your role"
          description="Your role does not include the component permission required to view patients."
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
        eyebrow="Patient care"
        title="Patient management"
        description="Register patients, review their details, and manage active records."
        actions={
          canEdit ? (
            <Link
              href={"/patients/new" as Route}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="size-4" />
              Add patient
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

      {canViewCards ? (
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">Total patients</p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">{summary.totalPatients}</p>
              </div>
              <span className="rounded-xl bg-slate-100 p-3 text-slate-600"><Users className="size-5" /></span>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">Active</p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">{summary.activePatients}</p>
              </div>
              <span className="rounded-xl bg-emerald-50 p-3 text-emerald-600"><UserCheck className="size-5" /></span>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-slate-400">Inactive</p>
                <p className="mt-2 text-2xl font-semibold text-slate-950">{summary.inactivePatients}</p>
              </div>
              <span className="rounded-xl bg-rose-50 p-3 text-rose-600"><UserX className="size-5" /></span>
            </div>
          </div>
        </section>
      ) : null}

      {canViewTable ? (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by name, patient code, or phone"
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
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="h-14 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : patients.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<Users className="size-6" />}
                title={hasFilters ? "No patients match these filters" : "No patients yet"}
                description={
                  hasFilters
                    ? "Try a different name, code, phone number, or status."
                    : "Register the first patient to start building records."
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
                      href={"/patients/new" as Route}
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                    >
                      <Plus className="size-4" />
                      Add patient
                    </Link>
                  ) : null
                }
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      <th className="px-5 py-3">Patient</th>
                      <th className="px-5 py-3">Phone</th>
                      <th className="px-5 py-3">Gender / Age</th>
                      <th className="px-5 py-3">Diagnosis</th>
                      <th className="px-5 py-3">Status</th>
                      {showActions ? <th className="px-5 py-3 text-right">Actions</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {patients.map((patient) => (
                      <tr key={patient._id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60">
                        <td className="px-5 py-4">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">{patient.fullName}</p>
                            <p className="truncate font-mono text-[11px] text-slate-400">{patient.patientCode}</p>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600">{patient.phoneNumber || "-"}</td>
                        <td className="px-5 py-4 text-sm text-slate-600">
                          {patient.gender} <span className="text-slate-400">/</span> {getPatientAge(patient)}
                        </td>
                        <td className="max-w-[16rem] px-5 py-4 text-sm text-slate-500">
                          <span className="line-clamp-2">{formatDiagnosis(patient.diagnosis)}</span>
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge active={patient.isActive} />
                        </td>
                        {showActions ? (
                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-1">
                              {canViewDetail ? (
                                <Link
                                  href={`/patients/${getPatientPublicId(patient)}` as Route}
                                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                  aria-label={`View ${patient.fullName}`}
                                  title="View patient"
                                >
                                  <Eye className="size-4" />
                                </Link>
                              ) : null}
                              {canEdit ? (
                                <Link
                                  href={`/patients/${getPatientPublicId(patient)}/edit` as Route}
                                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                  aria-label={`Edit ${patient.fullName}`}
                                  title="Edit patient"
                                >
                                  <Pencil className="size-4" />
                                </Link>
                              ) : null}
                              {canManageStatus ? (
                                <button
                                  type="button"
                                  onClick={() => setStatusTarget(patient)}
                                  className={cn(
                                    "rounded-lg p-2 transition hover:bg-slate-100",
                                    patient.isActive
                                      ? "text-rose-500 hover:text-rose-600"
                                      : "text-emerald-600 hover:text-emerald-700",
                                  )}
                                  aria-label={`${patient.isActive ? "Deactivate" : "Activate"} ${patient.fullName}`}
                                  title={patient.isActive ? "Deactivate patient" : "Activate patient"}
                                >
                                  <Power className="size-4" />
                                </button>
                              ) : null}
                              {canManageStatus ? (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(patient)}
                                  className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                  aria-label={`Delete ${patient.fullName}`}
                                  title="Delete patient"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              ) : null}
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-500">
                  Showing page {page} of {totalPages} ({totalPatients} result{totalPatients === 1 ? "" : "s"})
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
                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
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
        title={statusTarget?.isActive ? "Deactivate patient?" : "Activate patient?"}
        description={
          statusTarget?.isActive
            ? `${statusTarget.fullName} will be marked inactive. Their record will remain saved.`
            : `${statusTarget?.fullName ?? "This patient"} will be marked active again.`
        }
        confirmLabel={statusTarget?.isActive ? "Deactivate" : "Activate"}
        tone={statusTarget?.isActive ? "danger" : "default"}
        loading={statusSaving}
        onConfirm={() => void handleStatusChange()}
        onClose={() => {
          if (!statusSaving) setStatusTarget(null);
        }}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete patient?"
        description={
          deleteTarget
            ? `${deleteTarget.fullName} (${deleteTarget.patientCode}) will be removed from the patient list. This is a soft delete and the record will no longer appear in the frontend.`
            : "This patient will be removed."
        }
        confirmLabel="Delete patient"
        tone="danger"
        loading={deleteSaving}
        onConfirm={() => void handleDelete()}
        onClose={() => {
          if (!deleteSaving) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
