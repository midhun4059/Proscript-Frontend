"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { AlertCircle, ArrowLeft, LoaderCircle, Power } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";

import { getDoctorById, updateDoctor, updateDoctorStatus } from "../doctors.api";
import type { Doctor } from "../doctors.types";
import {
  getDoctorPublicId,
  getDoctorUser,
  getDoctorUserName,
  toDoctorFormValues,
  toDoctorUpdatePayload,
} from "../doctors.utils";
import type { DoctorFormValues } from "../doctors.validation";
import { DoctorForm } from "./doctor-form";

type DoctorEditViewProps = {
  doctorId: string;
};

export function DoctorEditView({ doctorId }: DoctorEditViewProps) {
  const router = useRouter();
  const canEdit = useHasComponentPermission("doctor_management", "doctor_edit");
  const canManageStatus = useHasComponentPermission("doctor_management", "doctor_status");

  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);

  const loadDoctor = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    try {
      const result = await getDoctorById(doctorId);
      setDoctor(result);
    } catch (error) {
      setDoctor(null);
      setLoadError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  useEffect(() => {
    if (!canEdit) {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data for the edit form.
    void loadDoctor();
  }, [canEdit, loadDoctor]);

  async function handleSubmit(values: DoctorFormValues) {
    if (!doctor) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      await updateDoctor(getDoctorPublicId(doctor), toDoctorUpdatePayload(values));
      router.push("/doctors" as Route);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  function handleCancel() {
    if (window.history.length > 1) {
      router.back();
      return;
    }

    router.push(`/doctors/${doctorId}` as Route);
  }

  async function handleStatusChange() {
    if (!doctor) return;
    setStatusSaving(true);
    try {
      const updated = await updateDoctorStatus(getDoctorPublicId(doctor), !doctor.isActive);
      setDoctor((current) => (current ? { ...current, ...updated } : current));
      setStatusOpen(false);
    } catch {
      // API client toasts backend message.
    } finally {
      setStatusSaving(false);
    }
  }

  if (!canEdit) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Doctor management"
          title="Edit doctor"
          description="Update the doctor profile."
        />
        <AccessDeniedCard
          title="Editing doctors is not enabled for your role"
          description="Your role does not include the doctor-edit component permission."
          backHref={`/doctors/${doctorId}` as Route}
          backLabel="Back to doctor"
        />
      </div>
    );
  }

  const user = doctor ? getDoctorUser(doctor) : null;

  return (
    <div className="space-y-6">
      <Link
        href={`/doctors/${doctorId}` as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to doctor
      </Link>

      <PageHeader
        eyebrow="Doctor management"
        title={doctor ? `Edit ${getDoctorUserName(doctor)}` : "Edit practitioner"}
        description="Update practitioner details, consultation fees, and weekly OPD availability."
      />

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-teal-600" />
          Loading doctor...
        </div>
      ) : !doctor ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
            <div className="flex-1">{loadError ?? "This doctor could not be loaded."}</div>
          </div>
          <button
            type="button"
            onClick={() => void loadDoctor()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
          >
            Try again
          </button>
        </div>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <DoctorForm
            mode="edit"
            defaultValues={toDoctorFormValues(doctor)}
            selectedUser={user}
            submitting={submitting}
            error={submitError}
            submitLabel="Save practitioner details"
            statusControl={
              <div className="flex min-h-11 flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
                <div className="flex items-center gap-2">
                  <StatusBadge active={doctor.isActive} />
                  <span className="text-xs text-slate-500">
                    {doctor.isActive
                      ? "Accepting appointments"
                      : "Not accepting appointments"}
                  </span>
                </div>
                {canManageStatus ? (
                  <button
                    type="button"
                    onClick={() => setStatusOpen(true)}
                    className={
                      doctor.isActive
                        ? "inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:border-rose-300 hover:bg-rose-50"
                        : "inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                    }
                  >
                    <Power className="size-3.5" />
                    {doctor.isActive ? "Deactivate" : "Activate"}
                  </button>
                ) : null}
              </div>
            }
            onSubmit={handleSubmit}
            onCancel={handleCancel}
          />
        </section>
      )}

      <ConfirmDialog
        open={statusOpen}
        title={doctor?.isActive ? "Deactivate doctor?" : "Activate doctor?"}
        description={
          doctor?.isActive
            ? `${getDoctorUserName(doctor)} will be marked inactive. The profile will remain saved.`
            : `${doctor ? getDoctorUserName(doctor) : "This doctor"} will be marked active again.`
        }
        confirmLabel={doctor?.isActive ? "Deactivate" : "Activate"}
        tone={doctor?.isActive ? "danger" : "default"}
        loading={statusSaving}
        onConfirm={() => void handleStatusChange()}
        onClose={() => {
          if (!statusSaving) setStatusOpen(false);
        }}
      />
    </div>
  );
}
