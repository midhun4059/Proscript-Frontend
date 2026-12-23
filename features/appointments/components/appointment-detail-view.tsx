"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  ClipboardPlus,
  Clock3,
  LoaderCircle,
  Pencil,
  Stethoscope,
  UserRound,
} from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { refreshPermissions } from "@/features/auth/auth.actions";
import { usePrescriptionPermissions } from "@/features/prescriptions/prescriptions.permissions";
import { getApiErrorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";
import { useAppDispatch } from "@/store/hooks";

import { getAppointmentById, updateAppointmentStatus } from "../appointments.api";
import { useAppointmentPermissions } from "../appointments.permissions";
import type { Appointment, AppointmentStatus } from "../appointments.types";
import {
  formatAppointmentDate,
  formatAppointmentTime,
  getAppointmentDoctorName,
  getAppointmentPatientName,
  getAppointmentPatientPhone,
  getAppointmentPublicId,
  getSeverityClasses,
  getSeverityLabel,
  getStatusClasses,
  isAppointmentActive,
  isTerminalAppointmentStatus,
} from "../appointments.utils";
import { AppointmentStatusSelect } from "./appointment-status-select";

type AppointmentDetailViewProps = {
  appointmentId: string;
};

function DetailRow({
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
      <span className="mt-0.5 rounded-lg bg-[#F4F7FD] p-2 text-[#175CD3]">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-xs font-medium text-slate-400">{label}</dt>
        <dd className="mt-1 break-words text-sm font-medium leading-6 text-[#101B35]">
          {children}
        </dd>
      </div>
    </div>
  );
}

export function AppointmentDetailView({
  appointmentId,
}: AppointmentDetailViewProps) {
  const dispatch = useAppDispatch();
  const { canViewTable, canEdit, canManageStatus } =
    useAppointmentPermissions();
  const { canCreate: canCreatePrescription } = usePrescriptionPermissions();

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const statusUpdatingRef = useRef(false);

  const loadAppointment = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setAppointment(await getAppointmentById(appointmentId));
    } catch (reason) {
      setAppointment(null);
      setLoadError(getApiErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    if (!canViewTable) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote appointment data.
    void loadAppointment();
  }, [canViewTable, loadAppointment, reloadKey]);

  async function handleStatusChange(status: AppointmentStatus) {
    if (
      !appointment ||
      statusUpdatingRef.current ||
      appointment.appointmentStatus === status
    ) {
      return;
    }

    const previousStatus = appointment.appointmentStatus;

    statusUpdatingRef.current = true;
    setStatusUpdating(true);
    setAppointment({ ...appointment, appointmentStatus: status });

    try {
      const updated = await updateAppointmentStatus(
        getAppointmentPublicId(appointment),
        status,
      );
      setAppointment(updated);
      void refreshPermissions(dispatch);
    } catch {
      setAppointment({ ...appointment, appointmentStatus: previousStatus });
    } finally {
      statusUpdatingRef.current = false;
      setStatusUpdating(false);
    }
  }

  if (!canViewTable) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="OPD Appointment"
          title="Appointment details"
          description="Review the appointment schedule and status."
        />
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
      <Link
        href={"/appointments" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-[#155EEF]"
      >
        <ArrowLeft className="size-4" />
        Back to appointments
      </Link>

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-[#155EEF]" />
          Loading appointment...
        </div>
      ) : !appointment ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-sm leading-6 text-rose-700"
          >
            <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
            <div className="flex-1">
              {loadError ?? "This appointment could not be loaded."}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#101B35]"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <PageHeader
            eyebrow="OPD Appointment"
            title={getAppointmentPatientName(appointment)}
            description="Review the appointment details and manage its consultation status."
            actions={
              canEdit || canCreatePrescription ? (
                <div className="flex flex-wrap items-center gap-2">
                  {canCreatePrescription ? (
                    <Link
                      href={
                        `/prescription/create?appointmentId=${encodeURIComponent(getAppointmentPublicId(appointment))}` as Route
                      }
                      className="inline-flex items-center gap-2 rounded-xl border border-[#155EEF] bg-white px-4 py-2.5 text-sm font-semibold text-[#155EEF] shadow-sm transition hover:bg-[#F4F7FD]"
                    >
                      <ClipboardPlus className="size-4" />
                      Create prescription
                    </Link>
                  ) : null}
                  {canEdit ? (
                    <Link
                      href={
                        `/appointments/${getAppointmentPublicId(appointment)}/edit` as Route
                      }
                      className="inline-flex items-center gap-2 rounded-xl bg-[#155EEF] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#175CD3]"
                    >
                      <Pencil className="size-4" />
                      Edit appointment
                    </Link>
                  ) : null}
                </div>
              ) : null
            }
          />

          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#155EEF] text-base font-semibold text-white">
              {getAppointmentPatientName(appointment)
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase() || "P"}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[#101B35]">
                  {getAppointmentPatientPhone(appointment)}
                </p>
                <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-[#175CD3] ring-1 ring-sky-100">
                  {appointment.existingPatient
                    ? "Returning patient"
                    : "New patient"}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {appointment.appointmentType}
              </p>
            </div>
            <span
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold ring-1",
                getStatusClasses(appointment.appointmentStatus),
              )}
            >
              {appointment.appointmentStatus}
            </span>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-[#101B35]">
                Appointment details
              </h2>
              <dl className="mt-5 space-y-5">
                <DetailRow
                  icon={<UserRound className="size-4" />}
                  label="Patient"
                >
                  {getAppointmentPatientName(appointment)}
                </DetailRow>
                <DetailRow
                  icon={<Stethoscope className="size-4" />}
                  label="Doctor"
                >
                  {getAppointmentDoctorName(appointment)}
                </DetailRow>
                <DetailRow
                  icon={<CalendarDays className="size-4" />}
                  label="Date"
                >
                  {formatAppointmentDate(appointment.appointmentDateTime)}
                </DetailRow>
                <DetailRow
                  icon={<Clock3 className="size-4" />}
                  label="Time"
                >
                  {formatAppointmentTime(appointment.appointmentDateTime)}
                </DetailRow>
              </dl>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-[#101B35]">
                Clinical information
              </h2>
              <dl className="mt-5 space-y-5">
                <DetailRow
                  icon={<Stethoscope className="size-4" />}
                  label="Reason / symptoms"
                >
                  {appointment.disease || "-"}
                </DetailRow>
                <DetailRow
                  icon={<AlertCircle className="size-4" />}
                  label="Severity"
                >
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1",
                      getSeverityClasses(appointment.severityRating),
                    )}
                  >
                    {getSeverityLabel(appointment.severityRating)}
                  </span>
                </DetailRow>
                <div className="space-y-3">
                  <p className="text-xs font-medium text-slate-400">Status</p>
                  <AppointmentStatusSelect
                    value={appointment.appointmentStatus}
                    disabled={
                      !canManageStatus ||
                      statusUpdating ||
                      isTerminalAppointmentStatus(
                        appointment.appointmentStatus,
                      )
                    }
                    loading={statusUpdating}
                    label="Appointment status"
                    onChange={(status) => void handleStatusChange(status)}
                  />
                  {!canManageStatus ? (
                    <p className="text-xs text-slate-500">
                      Your role cannot change appointment status.
                    </p>
                  ) : null}
                </div>
              </dl>
            </section>
          </div>

          <section className="rounded-2xl border border-[#155EEF]/15 bg-[#F4F7FD] p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="rounded-xl bg-[#155EEF] p-2.5 text-white shadow-sm">
                  <Stethoscope className="size-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[#101B35]">
                    Clinical consultation
                  </h2>
                  <p className="mt-1 max-w-xl text-sm leading-6 text-slate-500">
                    {isAppointmentActive(appointment.appointmentStatus)
                      ? "Move this appointment into consultation when the patient is ready. Consultation notes and prescriptions will appear here when that module is available."
                      : "Consultation is closed for this appointment. Update the status from the appointment list if it needs to be reopened."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={
                  !canManageStatus ||
                  statusUpdating ||
                  appointment.appointmentStatus === "In Consultation" ||
                  !isAppointmentActive(appointment.appointmentStatus)
                }
                onClick={() => void handleStatusChange("In Consultation")}
                className={cn(
                  "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition",
                  canManageStatus &&
                    isAppointmentActive(appointment.appointmentStatus) &&
                    appointment.appointmentStatus !== "In Consultation"
                    ? "bg-[#155EEF] text-white shadow-sm hover:bg-[#175CD3]"
                    : "cursor-not-allowed bg-slate-200 text-slate-500",
                )}
              >
                {statusUpdating ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Stethoscope className="size-4" />
                )}
                {appointment.appointmentStatus === "In Consultation"
                  ? "Consultation in progress"
                  : !isAppointmentActive(appointment.appointmentStatus)
                    ? "Consultation closed"
                    : "Start consultation"}
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
