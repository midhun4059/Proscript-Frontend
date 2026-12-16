"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { ArrowLeft, CalendarPlus } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { refreshPermissions } from "@/features/auth/auth.actions";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useAppDispatch } from "@/store/hooks";

import { createAppointment } from "../appointments.api";
import { useAppointmentPermissions } from "../appointments.permissions";
import { toCreateAppointmentPayload } from "../appointments.utils";
import type { AppointmentFormValues } from "../appointments.validation";
import { AppointmentForm } from "./appointment-form";

export function AppointmentCreateView() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { canCreate } = useAppointmentPermissions();

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(values: AppointmentFormValues) {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await createAppointment(toCreateAppointmentPayload(values));
      void refreshPermissions(dispatch);
      router.push("/appointments" as Route);
    } catch (error) {
      // Backend conflict/validation message is toasted by the API client too.
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (!canCreate) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#155EEF]">
            OPD Appointment
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#101B35] sm:text-3xl">
            Book appointment slot
          </h1>
        </div>
        <AccessDeniedCard
          title="Adding appointments is not enabled for your role"
          description="Your role does not include the appointment-add component permission."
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

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="rounded-2xl bg-[#155EEF] p-3 text-white shadow-sm">
            <CalendarPlus className="size-5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#155EEF]">
              OPD Appointment
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#101B35] sm:text-3xl">
              Book appointment slot
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Select a patient and doctor, then choose the date, time, and clinical severity.
            </p>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-[#101B35]/5 sm:p-6">
        <AppointmentForm
          mode="create"
          submitting={submitting}
          error={submitError}
          submitLabel="Book appointment"
          onSubmit={handleSubmit}
          onCancel={() => router.push("/appointments" as Route)}
        />
      </section>
    </div>
  );
}
