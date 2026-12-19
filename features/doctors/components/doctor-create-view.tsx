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

import { createDoctor } from "../doctors.api";
import { toDoctorPayload } from "../doctors.utils";
import type { DoctorFormValues } from "../doctors.validation";
import { DoctorForm } from "./doctor-form";

export function DoctorCreateView() {
  const router = useRouter();
  const canEdit = useHasComponentPermission("doctor_management", "doctor_edit");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(values: DoctorFormValues) {
    setSubmitting(true);
    setSubmitError(null);

    try {
      await createDoctor(toDoctorPayload(values));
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

    router.push("/doctors" as Route);
  }

  if (!canEdit) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Doctor management"
          title="Add doctor"
          description="Link a user account to a doctor profile."
        />
        <AccessDeniedCard
          title="Adding doctors is not enabled for your role"
          description="Your role does not include the doctor-edit component permission."
          backHref="/doctors"
          backLabel="Back to doctors"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={"/doctors" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-4" />
        Back to doctors
      </Link>

      <PageHeader
        eyebrow="Doctor management"
        title="Add practitioner"
        description="Link a user account and configure consultation fees and weekly OPD availability."
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <DoctorForm
          mode="create"
          submitting={submitting}
          error={submitError}
          submitLabel="Save practitioner details"
          onSubmit={handleSubmit}
          onCancel={handleCancel}
        />
      </section>
    </div>
  );
}
