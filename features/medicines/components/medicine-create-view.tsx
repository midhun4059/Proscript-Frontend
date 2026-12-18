"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { ArrowLeft } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { PageHeader } from "@/components/ui/page-header";
import { getApiErrorMessage } from "@/lib/api/errors";

import { createMedicine } from "../medicines.api";
import { useMedicinePermissions } from "../medicines.permissions";
import { toCreateMedicinePayload } from "../medicines.utils";
import type { MedicineFormValues } from "../medicines.validation";
import { MedicineForm } from "./medicine-form";

export function MedicineCreateView() {
  const router = useRouter();
  const { canCreate } = useMedicinePermissions();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(values: MedicineFormValues) {
    setSubmitting(true);
    setSubmitError(null);

    try {
      const created = await createMedicine(toCreateMedicinePayload(values));
      router.push(`/medicine/${created._id}` as Route);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (!canCreate) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Formulary"
          title="Add medicine"
          description="Add a medicine to the clinic formulary."
        />
        <AccessDeniedCard
          title="Adding medicines is not enabled for your role"
          description="Your role does not include the medicine add component permission."
          backHref="/medicine"
          backLabel="Back to medicines"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href={"/medicine" as Route}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-950"
      >
        <ArrowLeft className="size-4" />
        Back to medicines
      </Link>

      <PageHeader
        eyebrow="Formulary"
        title="Add medicine"
        description="Record the medicine and, when the clinic stocks it, link it to an active medicine stock item."
      />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <MedicineForm
          mode="create"
          submitting={submitting}
          error={submitError}
          submitLabel="Save medicine"
          onSubmit={handleSubmit}
          onCancel={() => router.push("/medicine" as Route)}
        />
      </section>
    </div>
  );
}
