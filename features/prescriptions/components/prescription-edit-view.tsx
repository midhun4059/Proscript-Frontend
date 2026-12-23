"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { getDoctorById } from "@/features/appointments/appointments.api";
import { refreshPermissions } from "@/features/auth/auth.actions";
import type { Doctor } from "@/features/doctors/doctors.types";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useAppDispatch } from "@/store/hooks";

import {
  getPrescriptionById,
  updatePrescription,
} from "../prescriptions.api";
import {
  mapDoctorHeaderData,
  mapPatientDetailsData,
  mapPrescriptionToFormValues,
  toUpdatePrescriptionPayload,
  type PrescriptionFormValues,
} from "../prescriptions.form";
import { usePrescriptionPermissions } from "../prescriptions.permissions";
import type { Prescription } from "../prescriptions.types";
import {
  formatPrescriptionDate,
  getPrescriptionDoctor,
  getPrescriptionPatient,
} from "../prescriptions.utils";
import {
  PrescriptionBackLink,
  PrescriptionErrorState,
  PrescriptionLoadingState,
} from "./prescription-page-states";
import { PrescriptionForm } from "./prescription-form";

type PrescriptionEditViewProps = {
  prescriptionId: string;
};

export function PrescriptionEditView({
  prescriptionId,
}: PrescriptionEditViewProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { canEdit, canViewDetail } = usePrescriptionPermissions();

  const [prescription, setPrescription] = useState<Prescription | null>(null);
  const [doctorDetail, setDoctorDetail] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadPrescription = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    try {
      const result = await getPrescriptionById(prescriptionId);
      setPrescription(result);

      const doctor = getPrescriptionDoctor(result);

      if (doctor?._id) {
        try {
          setDoctorDetail(await getDoctorById(doctor._id));
        } catch {
          // Header falls back to the prescription's doctor details.
          setDoctorDetail(null);
        }
      } else {
        setDoctorDetail(null);
      }
    } catch (error) {
      setPrescription(null);
      setDoctorDetail(null);
      setLoadError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [prescriptionId]);

  useEffect(() => {
    if (!canEdit) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the prescription for the edit form.
    void loadPrescription();
  }, [canEdit, loadPrescription, reloadKey]);

  const initialValues = useMemo(
    () => (prescription ? mapPrescriptionToFormValues(prescription) : null),
    [prescription],
  );

  async function handleSubmit(values: PrescriptionFormValues) {
    if (!prescription) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const identifier = prescription.publicId?.trim() || prescriptionId;
      const updated = await updatePrescription(
        identifier,
        toUpdatePrescriptionPayload(values),
      );

      void refreshPermissions(dispatch);

      const targetId =
        updated.publicId?.trim() ||
        prescription.publicId?.trim() ||
        prescriptionId;
      router.push(`/prescription/${encodeURIComponent(targetId)}` as Route);
    } catch (error) {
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
            Prescription
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#101B35] sm:text-3xl">
            Edit prescription
          </h1>
        </div>
        <AccessDeniedCard
          title="Editing prescriptions is not enabled for your role"
          description="Your role does not include the prescription edit component permission."
          backHref={
            canViewDetail
              ? `/prescription/${encodeURIComponent(prescriptionId)}`
              : "/prescription"
          }
          backLabel={canViewDetail ? "Back to prescription" : "Back to prescriptions"}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 lg:space-y-5">
      <PrescriptionBackLink />

      {loading ? (
        <PrescriptionLoadingState />
      ) : !prescription || !initialValues ? (
        <PrescriptionErrorState
          message={loadError ?? "This prescription could not be loaded."}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : (
        <PrescriptionForm
          key={prescription._id}
          mode="edit"
          doctor={mapDoctorHeaderData(
            getPrescriptionDoctor(prescription),
            doctorDetail,
          )}
          patient={mapPatientDetailsData(
            getPrescriptionPatient(prescription),
          )}
          prescriptionDate={formatPrescriptionDate(prescription.createdAt)}
          initialValues={initialValues}
          submitting={submitting}
          submitError={submitError}
          onSubmit={handleSubmit}
          onCancel={() => router.push("/prescription" as Route)}
        />
      )}
    </div>
  );
}
