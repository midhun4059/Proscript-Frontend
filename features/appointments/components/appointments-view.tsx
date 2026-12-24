"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  CalendarDays,
  ChevronDown,
  Clock3,
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Stethoscope,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { refreshPermissions } from "@/features/auth/auth.actions";
import { getApiErrorMessage, isForbiddenError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { useAppDispatch } from "@/store/hooks";

import styles from "../appointments-colors.module.css";
import {
  deleteAppointment,
  getAppointmentQueue,
  getAppointments,
  updateAppointmentStatus,
} from "../appointments.api";
import { useAppointmentPermissions } from "../appointments.permissions";
import type {
  Appointment,
  AppointmentQueue,
  AppointmentSeverityFilter,
  AppointmentStatus,
  AppointmentsPagination,
} from "../appointments.types";
import {
  formatAppointmentTime,
  formatIstCalendarDate,
  getAppointmentDoctorName,
  getAppointmentPatientName,
  getAppointmentPatientPhone,
  getAppointmentPublicId,
  getIstDateInputValue,
  getSeverityClasses,
  getSeverityLabel,
  isAppointmentActive,
  isTerminalAppointmentStatus,
} from "../appointments.utils";
import {
  APPOINTMENT_SEVERITY_OPTIONS,
  APPOINTMENT_STATUS_OPTIONS,
} from "../appointments.validation";
import { AppointmentStatusSelect } from "./appointment-status-select";

type StatusFilter = "all" | AppointmentStatus;

const PAGE_LIMIT = 10;

type QueueCardProps = {
  title: string;
  label: string;
  icon: React.ReactNode;
  accentTextClass: string;
  accentIconBgClass: string;
  loading: boolean;
  emptyMessage: string;
  appointment?: Appointment | null;
  appointments?: Appointment[];
  count?: number;
  countLabel?: string;
  onCallToCabin?: (appointment: Appointment) => void;
  updatingIds?: Set<string>;
  callToCabinDisabled?: boolean;
};

function QueueCard({
  title,
  label,
  icon,
  accentTextClass,
  accentIconBgClass,
  loading,
  emptyMessage,
  appointment,
  appointments,
  count,
  countLabel,
  onCallToCabin,
  updatingIds,
  callToCabinDisabled = false,
}: QueueCardProps) {
  const list = appointments ?? (appointment ? [appointment] : []);

  return (
    <div
      className={cn(
        "flex min-h-[176px] flex-col rounded-2xl p-4 shadow-sm",
        styles.queueCard,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              "text-[11px] font-semibold uppercase tracking-[0.14em]",
              accentTextClass,
            )}
          >
            {label}
          </p>
          <h3 className={cn("mt-1 text-sm font-semibold leading-5", styles.queuePrimary)}>
            {title}
          </h3>
        </div>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl",
            accentIconBgClass,
            accentTextClass,
          )}
        >
          {icon}
        </span>
      </div>

      {loading ? (
        <div className="mt-4 space-y-2">
          <div className={cn("h-4 w-3/4 animate-pulse rounded", styles.queueSkeleton)} />
          <div className={cn("h-3 w-1/2 animate-pulse rounded", styles.queueSkeleton)} />
          <div className={cn("h-3 w-1/3 animate-pulse rounded", styles.queueSkeleton)} />
        </div>
      ) : typeof count === "number" ? (
        <div className="mt-4 flex flex-1 flex-col">
          <div className="flex items-end gap-2">
            <p className={cn("text-3xl font-semibold tracking-tight", styles.queuePrimary)}>
              {count}
            </p>
            <p className={cn("pb-1 text-xs font-medium", styles.queueMuted)}>
              {countLabel ?? "patients"}
            </p>
          </div>
          {list.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {list.map((item, index) => (
                <li
                  key={item._id}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-lg px-2.5 py-2",
                    styles.queueListRow,
                  )}
                >
                  <div className="min-w-0">
                    <p className={cn("truncate text-sm font-medium", styles.queuePrimary)}>
                      <span className={cn("mr-2 text-xs", styles.queueMuted)}>
                        {index + 1}.
                      </span>
                      {getAppointmentPatientName(item)}
                    </p>
                  </div>
                  <span className={cn("shrink-0 text-[11px] font-medium", styles.queueMuted)}>
                    {formatAppointmentTime(item.appointmentDateTime)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={cn("mt-3 text-sm leading-6", styles.queueMuted)}>
              {emptyMessage}
            </p>
          )}
        </div>
      ) : list.length > 0 ? (
        <div className="mt-4 min-w-0">
          <p className={cn("break-words text-base font-semibold", styles.queuePrimary)}>
            {getAppointmentPatientName(list[0])}
          </p>
          <p className={cn("mt-1 break-words text-sm leading-5", styles.queueMuted)}>
            {getAppointmentDoctorName(list[0])}
          </p>
          <p
            className={cn(
              "mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
              styles.queueTimePill,
            )}
          >
            <Clock3 className="size-3.5" />
            {formatAppointmentTime(list[0].appointmentDateTime)}
          </p>
          {onCallToCabin ? (
            <button
              type="button"
              disabled={
                callToCabinDisabled ||
                (updatingIds?.has(list[0]._id) ?? false)
              }
              title={
                callToCabinDisabled
                  ? "Your role cannot change appointment status."
                  : `Change ${getAppointmentPatientName(list[0])}'s status to In Consultation`
              }
              aria-label={`Call ${getAppointmentPatientName(list[0])} to cabin`}
              onClick={() => onCallToCabin(list[0])}
              className="mt-3 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#155EEF] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#004EEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/40 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-[#B8C4D9] disabled:shadow-none"
            >
              {updatingIds?.has(list[0]._id) ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <Stethoscope className="size-3.5" />
              )}
              Call to Cabin
            </button>
          ) : null}
        </div>
      ) : (
        <p className={cn("mt-4 text-sm leading-6", styles.queueMuted)}>
          {emptyMessage}
        </p>
      )}
    </div>
  );
}

﻿export function AppointmentsView() {
  const dispatch = useAppDispatch();
  const { canViewTable, canCreate, canEdit, canManageStatus, canDelete } =
    useAppointmentPermissions();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [pagination, setPagination] = useState<AppointmentsPagination>({
    totalAppointments: 0,
    currentPage: 1,
    totalPages: 1,
    limit: PAGE_LIMIT,
  });
  const [queue, setQueue] = useState<AppointmentQueue | null>(null);
  const [queueLoading, setQueueLoading] = useState(true);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [severityFilter, setSeverityFilter] = useState<
    AppointmentSeverityFilter | ""
  >("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusUpdatingIds, setStatusUpdatingIds] = useState<Set<string>>(
    new Set(),
  );
  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const statusUpdatingRef = useRef<Set<string>>(new Set());

  const queueDate = useMemo(
    () => dateFilter || getIstDateInputValue(),
    [dateFilter],
  );

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAppointments({
        page,
        limit: PAGE_LIMIT,
        search: search.trim() || undefined,
        severity: severityFilter || undefined,
        appointmentStatus: statusFilter === "all" ? undefined : statusFilter,
        appointmentDate: dateFilter || undefined,
      });

      setAppointments(result.appointments);
      setPagination(result.pagination);
      setError(null);
    } catch (reason) {
      setAppointments([]);
      setError(
        isForbiddenError(reason)
          ? "Your role does not include access to view appointments."
          : getApiErrorMessage(reason),
      );
    } finally {
      setLoading(false);
    }
  }, [dateFilter, page, search, severityFilter, statusFilter]);

  const loadQueue = useCallback(async (selectedDate: string) => {
    setQueueLoading(true);
    try {
      setQueue(await getAppointmentQueue(selectedDate));
      setQueueError(null);
    } catch (reason) {
      setQueue(null);
      setQueueError(getApiErrorMessage(reason));
    } finally {
      setQueueLoading(false);
    }
  }, []);

  useEffect(() => {
    if (searchInput.trim() === search) return;

    const timer = window.setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timer);
  }, [search, searchInput]);

  useEffect(() => {
    if (!canViewTable) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data on filter/page changes.
    void loadAppointments();
  }, [canViewTable, loadAppointments]);

  useEffect(() => {
    if (!canViewTable) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data for the live queue.
    void loadQueue(queueDate);
  }, [canViewTable, loadQueue, queueDate]);

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setStatusFilter("all");
    setSeverityFilter("");
    setDateFilter("");
    setPage(1);
  }

  async function handleStatusChange(
    appointment: Appointment,
    status: AppointmentStatus,
  ) {
    if (
      statusUpdatingRef.current.has(appointment._id) ||
      appointment.appointmentStatus === status
    ) {
      return;
    }

    const previousStatus = appointment.appointmentStatus;

    statusUpdatingRef.current.add(appointment._id);
    setStatusUpdatingIds(new Set(statusUpdatingRef.current));
    setAppointments((current) =>
      current.map((item) =>
        item._id === appointment._id
          ? { ...item, appointmentStatus: status }
          : item,
      ),
    );

    try {
      const updated = await updateAppointmentStatus(
        getAppointmentPublicId(appointment),
        status,
      );

      setAppointments((current) =>
        current.map((item) =>
          item._id === appointment._id ? updated : item,
        ),
      );
      void refreshPermissions(dispatch);
      void loadQueue(queueDate);
    } catch {
      setAppointments((current) =>
        current.map((item) =>
          item._id === appointment._id
            ? { ...item, appointmentStatus: previousStatus }
            : item,
        ),
      );
    } finally {
      statusUpdatingRef.current.delete(appointment._id);
      setStatusUpdatingIds(new Set(statusUpdatingRef.current));
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    setDeleteSaving(true);
    setDeleteError(null);

    try {
      await deleteAppointment(getAppointmentPublicId(deleteTarget));
      setDeleteTarget(null);
      void refreshPermissions(dispatch);
      await loadAppointments();
      await loadQueue(queueDate);
    } catch (reason) {
      setDeleteError(getApiErrorMessage(reason));
    } finally {
      setDeleteSaving(false);
    }
  }

  const hasFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    severityFilter !== "" ||
    dateFilter.length > 0;

  if (!canViewTable) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#155EEF]">
            OPD Appointment
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#101828] sm:text-3xl">
            OPD Appointment Booking
          </h1>
        </div>
        <AccessDeniedCard
          title="Appointments are not enabled for your role"
          description="Your role does not include the appointment table component permission."
          backHref="/dashboard"
          backLabel="Back to dashboard"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#EFF4FF] text-[#155EEF] ring-1 ring-[#D1E0FF]">
            <CalendarDays className="size-6" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-[#101828] sm:text-3xl">
              OPD Appointment Booking
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#667085]">
              Schedule doctor sessions, filter by clinical severity, and start
              prescriptions.
            </p>
          </div>
        </div>

        {canCreate ? (
          <Link
            href={"/appointments/new" as Route}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-[#155EEF] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#004EEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30"
          >
            <Plus className="size-4" />
            Book Appointment Slot
          </Link>
        ) : null}
      </div>

      <section className="overflow-hidden rounded-2xl bg-[#101B35] p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="relative flex size-2.5 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22C55E] opacity-60" />
                <span className="relative inline-flex size-2.5 rounded-full bg-[#22C55E]" />
              </span>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B8C4D9]">
                Live Clinic Consultation Queue Tracker
              </p>
            </div>
            <h2 className="mt-2 text-lg font-semibold text-[#F1F5F9]">
              Consultation tracker
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-medium text-[#E2E8F0]">
            <CalendarDays className="size-4 text-[#B8C4D9]" />
            {formatIstCalendarDate(queue?.date ?? queueDate)}
          </div>
        </div>

        {queueError ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100"
          >
            {queueError}
          </div>
        ) : null}

        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <QueueCard
            title="Inside Doctor's Cabin"
            label="In Consultation"
            appointment={queue?.inConsultation}
            loading={queueLoading}
            emptyMessage="No patient currently in consultation."
            icon={<Stethoscope className="size-4" />}
            accentTextClass={styles.queuePurpleText}
            accentIconBgClass={styles.queuePurpleIcon}
          />
          <QueueCard
            title="Up Next / Next to Consult"
            label="Next to Consult"
            appointment={queue?.nextPatient}
            loading={queueLoading}
            emptyMessage="No checked-in patients waiting."
            icon={<UserRound className="size-4" />}
            accentTextClass={styles.queueTealText}
            accentIconBgClass={styles.queueTealIcon}
            onCallToCabin={(appointment) => {
              void handleStatusChange(appointment, "In Consultation");
            }}
            updatingIds={statusUpdatingIds}
            callToCabinDisabled={!canManageStatus}
          />
          <QueueCard
            title="Waiting Lounge"
            label="Waiting Lounge"
            appointments={queue?.waitingPatients ?? []}
            count={queue?.waitingCount ?? 0}
            countLabel={
              (queue?.waitingCount ?? 0) === 1
                ? "patient waiting"
                : "patients waiting"
            }
            loading={queueLoading}
            emptyMessage="Waiting lounge is empty."
            icon={<Users className="size-4" />}
            accentTextClass={styles.queueAmberText}
            accentIconBgClass={styles.queueAmberIcon}
          />
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm leading-6 text-[#B42318]"
        >
          <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
          <div className="flex-1">{error}</div>
        </div>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-[#E4E7EC] bg-white shadow-sm">
        <div className="border-b border-[#EAECF0] px-4 py-3 sm:px-5 sm:py-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-[minmax(0,10rem)_repeat(3,minmax(0,1fr))] md:gap-2 xl:grid-cols-[minmax(0,14rem)_repeat(3,minmax(0,1fr))] 2xl:grid-cols-[minmax(0,16rem)_repeat(3,minmax(0,1fr))]">
            <form
              onSubmit={handleSearchSubmit}
              className="relative w-full sm:col-span-3 sm:max-w-sm md:col-span-1 md:max-w-none"
            >
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#98A2B3]"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search..."
                aria-label="Search appointments by patient, symptoms, doctor, or appointment details"
                className="h-10 w-full rounded-lg border border-[#D0D5DD] bg-white pl-9 pr-3 text-sm text-[#101828] shadow-sm outline-none transition placeholder:text-[#98A2B3] focus:border-[#155EEF] focus:ring-4 focus:ring-[#155EEF]/10 md:h-9"
              />
            </form>

            <div className="relative min-w-0">
              <label className="sr-only" htmlFor="appointment-date-filter">
                Appointment date
              </label>
              <CalendarDays
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-[#98A2B3]"
              />
              <input
                id="appointment-date-filter"
                type="date"
                value={dateFilter}
                onChange={(event) => {
                  setDateFilter(event.target.value);
                  setPage(1);
                }}
                className="h-10 w-full rounded-lg border border-[#D0D5DD] bg-white pl-8 pr-2 text-[13px] text-[#344054] shadow-sm outline-none transition focus:border-[#155EEF] focus:ring-4 focus:ring-[#155EEF]/10 md:h-9"
                aria-label="Filter by appointment date"
              />
            </div>

            <div className="relative min-w-0">
              <label className="sr-only" htmlFor="appointment-status-filter">
                Status
              </label>
              <select
                id="appointment-status-filter"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as StatusFilter);
                  setPage(1);
                }}
                className="h-10 w-full appearance-none rounded-lg border border-[#D0D5DD] bg-white pl-2.5 pr-7 text-[13px] text-[#344054] shadow-sm outline-none transition focus:border-[#155EEF] focus:ring-4 focus:ring-[#155EEF]/10 md:h-9"
                aria-label="Filter by appointment status"
              >
                <option value="all">All statuses</option>
                {APPOINTMENT_STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-[#98A2B3]"
              />
            </div>

            <div className="relative min-w-0">
              <label className="sr-only" htmlFor="appointment-severity-filter">
                Severity
              </label>
              <select
                id="appointment-severity-filter"
                value={severityFilter}
                onChange={(event) => {
                  setSeverityFilter(
                    event.target.value as AppointmentSeverityFilter | "",
                  );
                  setPage(1);
                }}
                className="h-10 w-full appearance-none rounded-lg border border-[#D0D5DD] bg-white pl-2.5 pr-7 text-[13px] text-[#344054] shadow-sm outline-none transition focus:border-[#155EEF] focus:ring-4 focus:ring-[#155EEF]/10 md:h-9"
                aria-label="Filter by clinical severity"
              >
                <option value="">All severities</option>
                {APPOINTMENT_SEVERITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-[#98A2B3]"
              />
            </div>
          </div>
        </div>

﻿        {loading && appointments.length === 0 ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-16 animate-pulse rounded-xl bg-[#F2F4F7]"
              />
            ))}
          </div>
        ) : appointments.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={
                hasFilters ? (
                  <Search className="size-6" />
                ) : (
                  <CalendarDays className="size-6" />
                )
              }
              title={
                hasFilters
                  ? "No appointments match these filters"
                  : "No appointments yet"
              }
              description={
                hasFilters
                  ? "Try a different search, date, or status."
                  : "Book the first appointment slot to get started."
              }
              action={
                hasFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#D0D5DD] bg-white px-4 py-2.5 text-sm font-semibold text-[#344054] transition hover:border-[#98A2B3] hover:text-[#101828]"
                  >
                    Clear filters
                  </button>
                ) : canCreate ? (
                  <Link
                    href={"/appointments/new" as Route}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#155EEF] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#004EEB]"
                  >
                    <Plus className="size-4" />
                    Book Appointment Slot
                  </Link>
                ) : null
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1280px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#EAECF0] bg-[#F8FAFC]">
                  {[
                    "SI NO",
                    "PATIENT",
                    "DOCTOR",
                    "TIME",
                    "REASON / SYMPTOMS",
                    "SEVERITY",
                    "STATUS",
                    "ACTIONS",
                    "CLINICAL CONSULT",
                  ].map((label) => (
                    <th
                      key={label}
                      className="px-4 py-3.5 text-[12px] font-semibold uppercase tracking-[0.04em] text-[#667085]"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {appointments.map((appointment, index) => {
                  const serialNumber =
                    (pagination.currentPage - 1) * pagination.limit + index + 1;
                  const statusUpdating = statusUpdatingIds.has(appointment._id);
                  const statusChangeDisabled =
                    !canManageStatus ||
                    statusUpdating ||
                    isTerminalAppointmentStatus(appointment.appointmentStatus);
                  const consultAvailable = isAppointmentActive(
                    appointment.appointmentStatus,
                  );

                  return (
                    <tr
                      key={appointment._id}
                      className="border-b border-[#EAECF0] transition-colors last:border-0 hover:bg-[#F8FAFC]"
                    >
                      <td className="px-4 py-4 align-middle text-sm font-semibold text-[#475467]">
                        {serialNumber}
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="break-words text-sm font-semibold text-[#101828]">
                              {getAppointmentPatientName(appointment)}
                            </p>
                            {appointment.existingPatient === false ? (
                              <span className="inline-flex items-center rounded-full bg-[#EFF8FF] px-2 py-0.5 text-[10px] font-bold tracking-[0.04em] text-[#175CD3] ring-1 ring-inset ring-[#B2DDFF]">
                                NEW
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 text-xs text-[#667085]">
                            {getAppointmentPatientPhone(appointment)}
                          </p>
                        </div>
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <p className="max-w-[14rem] break-words text-sm font-medium leading-5 text-[#101828]">
                          {getAppointmentDoctorName(appointment)}
                        </p>
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <p className="whitespace-nowrap text-sm font-semibold text-[#101828]">
                          {formatAppointmentTime(appointment.appointmentDateTime)}
                        </p>
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <p
                          className="line-clamp-2 max-w-[16rem] text-sm leading-5 text-[#475467]"
                          title={appointment.disease || ""}
                        >
                          {appointment.disease || "-"}
                        </p>
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <span
                          className={cn(
                            "inline-flex min-h-7 items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
                            getSeverityClasses(appointment.severityRating),
                          )}
                        >
                          {getSeverityLabel(appointment.severityRating)}
                        </span>
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <AppointmentStatusSelect
                          value={appointment.appointmentStatus}
                          disabled={statusChangeDisabled}
                          loading={statusUpdating}
                          label={`Status for ${getAppointmentPatientName(appointment)}`}
                          onChange={(status) => {
                            void handleStatusChange(appointment, status);
                          }}
                        />
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/appointments/${getAppointmentPublicId(appointment)}` as Route}
                            className="inline-flex size-9 items-center justify-center rounded-full border border-[#D0D5DD] bg-white text-[#475467] shadow-sm transition hover:border-[#98A2B3] hover:bg-[#F8FAFC] hover:text-[#155EEF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/20"
                            aria-label={`View appointment for ${getAppointmentPatientName(appointment)}`}
                            title="View appointment"
                          >
                            <Eye className="size-4" />
                          </Link>
                          {canEdit ? (
                            <Link
                              href={`/appointments/${getAppointmentPublicId(appointment)}/edit` as Route}
                              className="inline-flex size-9 items-center justify-center rounded-full border border-[#D0D5DD] bg-white text-[#475467] shadow-sm transition hover:border-[#98A2B3] hover:bg-[#F8FAFC] hover:text-[#155EEF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/20"
                              aria-label={`Edit appointment for ${getAppointmentPatientName(appointment)}`}
                              title="Edit appointment"
                            >
                              <Pencil className="size-4" />
                            </Link>
                          ) : null}
                          {canDelete ? (
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null);
                                setDeleteTarget(appointment);
                              }}
                              className="inline-flex size-9 items-center justify-center rounded-full border border-[#D0D5DD] bg-white text-[#475467] shadow-sm transition hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#DC2626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/15"
                              aria-label={`Delete appointment for ${getAppointmentPatientName(appointment)}`}
                              title="Delete appointment"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <Link
                          href={`/appointments/${getAppointmentPublicId(appointment)}` as Route}
                          className={cn(
                            "inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-xs font-semibold shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/25",
                            consultAvailable
                              ? "bg-[#155EEF] text-white hover:bg-[#004EEB]"
                              : "bg-[#F2F4F7] text-[#98A2B3] ring-1 ring-inset ring-[#E4E7EC]",
                          )}
                          aria-label={`View and consult ${getAppointmentPatientName(appointment)}`}
                          aria-disabled={!consultAvailable}
                          tabIndex={consultAvailable ? 0 : -1}
                          onClick={
                            consultAvailable
                              ? undefined
                              : (event) => event.preventDefault()
                          }
                          title={
                            consultAvailable
                              ? canManageStatus
                                ? "Open consultation workspace"
                                : "View appointment details"
                              : "Consultation is closed for this appointment"
                          }
                        >
                          <Stethoscope className="size-3.5" />
                          View &amp; Consult
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {appointments.length > 0 ? (
          <div className="flex flex-col gap-3 border-t border-[#EAECF0] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#667085]">
              Showing page {pagination.currentPage} of {pagination.totalPages} (
              {pagination.totalAppointments} result
              {pagination.totalAppointments === 1 ? "" : "s"})
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={pagination.currentPage <= 1 || loading}
                className="inline-flex items-center rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm font-semibold text-[#344054] transition hover:border-[#98A2B3] hover:text-[#101828] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() =>
                  setPage((current) =>
                    Math.min(pagination.totalPages, current + 1),
                  )
                }
                disabled={pagination.currentPage >= pagination.totalPages || loading}
                className="inline-flex items-center rounded-xl border border-[#D0D5DD] bg-white px-3 py-2 text-sm font-semibold text-[#344054] transition hover:border-[#98A2B3] hover:text-[#101828] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete appointment?"
        description={
          deleteTarget
            ? `The appointment for ${getAppointmentPatientName(deleteTarget)} will be removed and the doctor's slot will be released.`
            : "This appointment will be removed."
        }
        confirmLabel="Delete appointment"
        tone="danger"
        loading={deleteSaving}
        confirmDisabled={deleteSaving}
        onConfirm={() => void handleDelete()}
        onClose={() => {
          if (!deleteSaving) setDeleteTarget(null);
        }}
      >
        {deleteError ? (
          <div
            role="alert"
            className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-sm text-[#B42318]"
          >
            {deleteError}
          </div>
        ) : null}
      </ConfirmDialog>

      {deleteSaving ? (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl bg-[#101B35] px-4 py-3 text-sm font-medium text-white shadow-xl">
          <LoaderCircle className="size-4 animate-spin" />
          Deleting appointment...
        </div>
      ) : null}
    </div>
  );
}
