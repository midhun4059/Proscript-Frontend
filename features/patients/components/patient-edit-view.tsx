"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { AlertCircle, ArrowLeft, LoaderCircle, Power, Trash2 } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";

import {
  deletePatient,
  getPatientById,
  updatePatient,
  updatePatientStatus,
} from "../patients.api";
import type { Patient } from "../patients.types";
import {
  getPatientPublicId,
  toPatientFormValues,
  toPatientPayload,
} from "../patients.utils";
import type { PatientFormValues } from "../patients.validation";
import { PatientForm } from "./patient-form";

type PatientEditViewProps = {
  patientId: string;
};

export function PatientEditView({ patientId }: PatientEditViewProps) {
  const router = useRouter();
  const canEdit = useHasComponentPermission("patient_management", "edit_patient");
  const canManageStatus = useHasComponentPermission("patient_management", "patient_status");

  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteSaving, setDeleteSaving] = useState(false);

  const loadPatient = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    try {
      const result = await getPatientById(patientId);
      setPatient(result);
    } catch (error) {
      setPatient(null);
      setLoadError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    if (!canEdit) {
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetches remote data for the edit form.
    void loadPatient();
  }, [canEdit, loadPatient]);

  async function handleSubmit(values: PatientFormValues) {
    if (!patient) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      await updatePatient(getPatientPublicId(patient), toPatientPayload(values));
      router.push("/patients" as Route);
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

    router.push(`/patients/${patientId}` as Route);
  }

  async function handleStatusChange() {
    if (!patient) return;
    setStatusSaving(true);
    try {
      const updated = await updatePatientStatus(
        getPatientPublicId(patient),
        !patient.isActive,
      );
      setPatient((current) => (current ? { ...current, ...updated } : current));
      setStatusOpen(false);
    } catch {
      // API client toasts backend message.
    } finally {
      setStatusSaving(false);
    }
  }

  async function handleDelete() {
    if (!patient) return;
    setDeleteSaving(true);
    try {
      await deletePatient(getPatientPublicId(patient));
      setDeleteOpen(false);
      router.push("/patients" as Route);
    } catch {
      // API client toasts backend message.
    } finally {
      setDeleteSaving(false);
    }
  }

  if (!canEdit) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Patient care"
          title="Edit patient"
          description="Update the patient details."
        />
        <AccessDeniedCard
          title="Editing patients is not enabled for your role"
          description="Your role does not include the patient-edit component permission."
          backHref={`/patients/${patientId}` as Route}
          backLabel="Back to patient"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={`/patients/${patientId}` as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to patient
      </Link>

      <PageHeader
        eyebrow="Patient care"
        title={patient ? `Edit ${patient.fullName}` : "Edit patient"}
        description="Update patient details. Activation and deletion are managed here."
      />

      {loading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500 shadow-sm">
          <LoaderCircle className="size-5 animate-spin text-teal-600" />
          Loading patient...
        </div>
      ) : !patient ? (
        <div className="space-y-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
          >
            <AlertCircle className="mt-0.5 size-4.5 shrink-0" />
            <div className="flex-1">{loadError ?? "This patient could not be loaded."}</div>
          </div>
          <button
            type="button"
            onClick={() => void loadPatient()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <PatientForm
              defaultValues={toPatientFormValues(patient)}
              submitting={submitting}
              error={submitError}
              submitLabel="Save changes"
              currentPatientId={getPatientPublicId(patient)}
              onSubmit={handleSubmit}
              onCancel={handleCancel}
            />
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-950">Current record</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-slate-400">Patient code</dt>
                  <dd className="font-mono text-xs font-semibold text-slate-700">{patient.patientCode}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-slate-400">Status</dt>
                  <dd><StatusBadge active={patient.isActive} /></dd>
                </div>
              </dl>

              {canManageStatus ? (
                <button
                  type="button"
                  onClick={() => setStatusOpen(true)}
                  className={
                    patient.isActive
                      ? "mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-600 shadow-sm transition hover:border-rose-300 hover:bg-rose-50 sm:w-auto"
                      : "mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 sm:w-auto"
                  }
                >
                  <Power className="size-4" />
                  {patient.isActive ? "Deactivate patient" : "Activate patient"}
                </button>
              ) : null}
            </section>

            {canManageStatus ? (
              <section className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-rose-900">Delete patient</h2>
                <p className="mt-2 text-sm leading-6 text-rose-700">
                  Soft-deletes this patient. The record will no longer appear in the patient list.
                </p>
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-600 shadow-sm transition hover:bg-rose-50 sm:w-auto"
                >
                  <Trash2 className="size-4" />
                  Delete patient
                </button>
              </section>
            ) : null}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={statusOpen}
        title={patient?.isActive ? "Deactivate patient?" : "Activate patient?"}
        description={
          patient?.isActive
            ? `${patient.fullName} will be marked inactive. The record will remain saved.`
            : `${patient?.fullName ?? "This patient"} will be marked active again.`
        }
        confirmLabel={patient?.isActive ? "Deactivate" : "Activate"}
        tone={patient?.isActive ? "danger" : "default"}
        loading={statusSaving}
        onConfirm={() => void handleStatusChange()}
        onClose={() => {
          if (!statusSaving) setStatusOpen(false);
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete patient?"
        description={
          patient
            ? `${patient.fullName} (${patient.patientCode}) will be soft-deleted and removed from the frontend list.`
            : "This patient will be deleted."
        }
        confirmLabel="Delete patient"
        tone="danger"
        loading={deleteSaving}
        onConfirm={() => void handleDelete()}
        onClose={() => {
          if (!deleteSaving) setDeleteOpen(false);
        }}
      />
    </div>
  );
}
