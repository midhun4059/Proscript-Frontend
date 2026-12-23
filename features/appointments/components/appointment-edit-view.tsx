"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { AlertCircle, ArrowLeft, CalendarCog, LoaderCircle } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { refreshPermissions } from "@/features/auth/auth.actions";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useAppDispatch } from "@/store/hooks";

import { getAppointmentById, updateAppointment, updateAppointmentStatus } from "../appointments.api";
import { useAppointmentPermissions } from "../appointments.permissions";
import type { Appointment } from "../appointments.types";
import {
  getAppointmentDoctorName,
  getAppointmentPatientName,
  getAppointmentPublicId,
  toAppointmentFormValues,
  toUpdateAppointmentPayload,
} from "../appointments.utils";
import type { AppointmentFormValues } from "../appointments.validation";
import { AppointmentForm } from "./appointment-form";

type AppointmentEditViewProps = {
  appointmentId: string;
};

export function AppointmentEditView({
  appointmentId,
}: AppointmentEditViewProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { canEdit, canManageStatus } = useAppointmentPermissions();

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadAppointment = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const result = await getAppointmentById(appointmentId);
      setAppointment(result);
    } catch (error) {
      setAppointment(null);
      setLoadError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    if (!canEdit) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data for the edit form.
    void loadAppointment();
  }, [canEdit, loadAppointment]);

  async function handleSubmit(values: AppointmentFormValues) {
    if (!appointment) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const updated = await updateAppointment(
        getAppointmentPublicId(appointment),
        toUpdateAppointmentPayload(values),
      );
      setAppointment(updated);

      if (
        canManageStatus &&
        values.appointmentStatus !== appointment.appointmentStatus
      ) {
        const statusUpdated = await updateAppointmentStatus(
          getAppointmentPublicId(updated),
          values.appointmentStatus,
        );
        setAppointment(statusUpdated);
      }

      void refreshPermissions(dispatch);
      router.push("/appointments" as Route);
    } catch (error) {
      // Backend conflict/validation message is toasted by the API client too.
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (!canEdit) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#155EEF]">
            OPD Appointment
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#101B35] sm:text-3xl">
            Edit appointment
          </h1>
        </div>
        <AccessDeniedCard
          title="Editing appointments is not enabled for your role"
          description="Your role does not include the appointment-edit component permission."
          backHref="/appointments"
          backLabel="Back to appointments"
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

      <div className="flex items-start gap-3">
        <span className="rounded-2xl bg-[#155EEF] p-3 text-white shadow-sm">
          <CalendarCog className="size-5" />
        </span>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#155EEF]">
            OPD Appointment
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#101B35] sm:text-3xl">
            Edit appointment
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            {appointment
              ? `${getAppointmentPatientName(appointment)} with ${getAppointmentDoctorName(appointment)}`
              : "Update the appointment details and clinical severity."}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-[#155EEF]" />
          Loading appointment...
        </div>
      ) : !appointment ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
            <div className="flex-1">
              {loadError ?? "This appointment could not be loaded."}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadAppointment()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-[#101B35]"
          >
            Try again
          </button>
        </div>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-[#101B35]/5 sm:p-6">
          <AppointmentForm
            mode="edit"
            defaultValues={toAppointmentFormValues(appointment)}
            selectedPatient={appointment.patientId ?? null}
            selectedDoctor={appointment.doctorId ?? null}
            canEditStatus={canManageStatus}
            submitting={submitting}
            error={submitError}
            submitLabel="Save changes"
            onSubmit={handleSubmit}
            onCancel={() => router.push("/appointments" as Route)}
          />
        </section>
      )}
    </div>
  );
}
