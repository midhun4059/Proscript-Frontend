"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  getAppointmentById,
  getDoctorById,
} from "@/features/appointments/appointments.api";
import type { Appointment } from "@/features/appointments/appointments.types";
import { refreshPermissions } from "@/features/auth/auth.actions";
import type { Doctor } from "@/features/doctors/doctors.types";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useAppDispatch } from "@/store/hooks";

import { createPrescription } from "../prescriptions.api";
import { usePrescriptionHistory } from "../prescriptions.history";
import {
  formatTodayPrescriptionDate,
  mapDoctorHeaderData,
  mapPatientDetailsData,
  toCreatePrescriptionPayload,
  type PrescriptionFormValues,
} from "../prescriptions.form";
import { usePrescriptionPermissions } from "../prescriptions.permissions";
import type { PrescriptionHistoryItem } from "../prescriptions.types";
import { PrescriptionHistoryButton } from "./prescription-history-button";
import { PrescriptionHistoryDrawer } from "./prescription-history-drawer";
import {
  PrescriptionBackLink,
  PrescriptionErrorState,
  PrescriptionLoadingState,
} from "./prescription-page-states";
import { PrescriptionForm } from "./prescription-form";

type PrescriptionCreateViewProps = {
  appointmentId?: string;
};

const APPOINTMENT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

function isValidAppointmentIdentifier(value: string | undefined): boolean {
  const trimmed = value?.trim() ?? "";

  if (!trimmed) {
    return false;
  }

  // Opaque publicId (e.g. apt_...) or legacy Mongo _id.
  return trimmed.startsWith("apt_") || APPOINTMENT_ID_PATTERN.test(trimmed);
}

export function PrescriptionCreateView({
  appointmentId,
}: PrescriptionCreateViewProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { canCreate, canViewDetail } = usePrescriptionPermissions();

  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [doctorDetail, setDoctorDetail] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [pendingHistoryNavigation, setPendingHistoryNavigation] = useState<
    string | null
  >(null);

  const hasValidAppointmentId = isValidAppointmentIdentifier(appointmentId);
  const historyPatientId = appointment?.patientId
    ? appointment.patientId.publicId?.trim() || appointment.patientId._id
    : null;
  const {
    history,
    loading: historyLoading,
    error: historyError,
    canRefresh: canRefreshHistory,
    refresh: refreshHistory,
  } = usePrescriptionHistory({
    patientId: historyPatientId,
    canView: canViewDetail,
  });

  const closeHistory = useCallback(() => setHistoryOpen(false), []);

  const loadContext = useCallback(async () => {
    if (!appointmentId || !isValidAppointmentIdentifier(appointmentId)) {
      setAppointment(null);
      setDoctorDetail(null);
      setLoadError("A valid appointment is required to create a prescription.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);

    try {
      const result = await getAppointmentById(appointmentId);

      setAppointment(result);

      const doctorId =
        result.doctorId?.publicId?.trim() || result.doctorId?._id;

      if (doctorId) {
        try {
          setDoctorDetail(await getDoctorById(doctorId));
        } catch {
          // Header falls back to the appointment's doctor details.
          setDoctorDetail(null);
        }
      } else {
        setDoctorDetail(null);
      }
    } catch (error) {
      setAppointment(null);
      setDoctorDetail(null);
      setLoadError(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    if (!canCreate) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads appointment context for the create form.
    void loadContext();
  }, [canCreate, loadContext, reloadKey]);

  async function handleSubmit(values: PrescriptionFormValues) {
    if (!appointment || !appointment.patientId || !appointment.doctorId) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const created = await createPrescription(
        toCreatePrescriptionPayload(
          {
            patientId: appointment.patientId._id,
            doctorId: appointment.doctorId._id,
            appointmentId: appointment._id,
          },
          values,
        ),
      );

      void refreshPermissions(dispatch);

      const targetId = created.publicId?.trim() || created._id;
      router.push(`/prescription/${encodeURIComponent(targetId)}` as Route);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  function handleSelectHistoryItem(item: PrescriptionHistoryItem) {
    if (hasUnsavedChanges) {
      setPendingHistoryNavigation(item.publicId);
      return;
    }

    setHistoryOpen(false);
    router.push(`/prescription/${encodeURIComponent(item.publicId)}` as Route);
  }

  function handleConfirmHistoryNavigation() {
    const target = pendingHistoryNavigation;
    setPendingHistoryNavigation(null);

    if (!target) {
      return;
    }

    setHistoryOpen(false);
    router.push(`/prescription/${encodeURIComponent(target)}` as Route);
  }

  if (!canCreate) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#155EEF]">
            Prescription
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#101B35] sm:text-3xl">
            Create prescription
          </h1>
        </div>
        <AccessDeniedCard
          title="Creating prescriptions is not enabled for your role"
          description="Your role does not include the prescription actions component permission."
          backHref="/prescription"
          backLabel="Back to prescriptions"
        />
      </div>
    );
  }

  const patient = appointment?.patientId ?? null;
  const doctor = appointment?.doctorId ?? null;
  const historyButtonDisabled = loading;

  return (
    <div className="space-y-4 lg:space-y-5">
      <div
        inert={historyOpen ? true : undefined}
        className="space-y-4 lg:space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PrescriptionBackLink />
          <PrescriptionHistoryButton
            open={historyOpen}
            onToggle={() => setHistoryOpen((current) => !current)}
            disabled={historyButtonDisabled}
          />
        </div>

        {!hasValidAppointmentId ? (
        <PrescriptionErrorState
          message="A valid appointment is required to create a prescription. Open this page from an appointment to load the patient and doctor details."
          secondaryHref="/appointments"
          secondaryLabel="Go to appointments"
        />
      ) : loading ? (
        <PrescriptionLoadingState message="Loading appointment details..." />
      ) : !appointment || !patient || !doctor ? (
        <PrescriptionErrorState
          message={
            loadError ??
            (appointment
              ? "This appointment is missing patient or doctor details, so a prescription cannot be created from it."
              : "This appointment could not be loaded.")
          }
          onRetry={() => setReloadKey((key) => key + 1)}
          secondaryHref="/appointments"
          secondaryLabel="Back to appointments"
        />
      ) : (
        <PrescriptionForm
          mode="create"
          doctor={mapDoctorHeaderData(doctor, doctorDetail)}
          patient={mapPatientDetailsData(patient)}
          consultationFeeConfig={doctorDetail?.consultationFee ?? null}
          prescriptionDate={formatTodayPrescriptionDate()}
          submitting={submitting}
          submitError={submitError}
          onDirtyChange={setHasUnsavedChanges}
          onSubmit={handleSubmit}
          onCancel={() => router.push("/prescription" as Route)}
        />
      )}
      </div>

      <PrescriptionHistoryDrawer
        open={historyOpen}
        onClose={closeHistory}
        history={history}
        loading={historyLoading}
        error={historyError}
        onRetry={canRefreshHistory ? refreshHistory : undefined}
        currentPrescriptionPublicId={null}
        loadingPublicId={null}
        detailError={null}
        onSelect={handleSelectHistoryItem}
        disableEscape={pendingHistoryNavigation !== null}
      />

      <ConfirmDialog
        open={pendingHistoryNavigation !== null}
        title="Discard unsaved prescription?"
        description="You have unsaved changes in this new prescription. Opening another visit will discard them."
        confirmLabel="Discard & open visit"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={handleConfirmHistoryNavigation}
        onClose={() => setPendingHistoryNavigation(null)}
      />
    </div>
  );
}
