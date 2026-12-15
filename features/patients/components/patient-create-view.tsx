"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { ArrowLeft } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";
import { getApiErrorMessage } from "@/lib/api/errors";

import { createPatient } from "../patients.api";
import { toPatientPayload } from "../patients.utils";
import type { PatientFormValues } from "../patients.validation";
import { PatientForm } from "./patient-form";

export function PatientCreateView() {
  const router = useRouter();
  const canEdit = useHasComponentPermission("patient_management", "edit_patient");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(values: PatientFormValues) {
    setSubmitting(true);
    setSubmitError(null);

    try {
      await createPatient(toPatientPayload(values));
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

    router.push("/patients" as Route);
  }

  if (!canEdit) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Patient care"
          title="Add patient"
          description="Register a new patient record."
        />
        <AccessDeniedCard
          title="Adding patients is not enabled for your role"
          description="Your role does not include the patient-edit component permission."
          backHref="/patients"
          backLabel="Back to patients"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={"/patients" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to patients
      </Link>

      <PageHeader
        eyebrow="Patient care"
        title="Add patient"
        description="Register the patient details. You can review or edit them after saving."
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <PatientForm
          submitting={submitting}
          error={submitError}
          submitLabel="Create patient"
          onSubmit={handleSubmit}
          onCancel={handleCancel}
        />
      </section>
    </div>
  );
}
