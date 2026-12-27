"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { getDoctorById } from "@/features/appointments/appointments.api";
import { refreshPermissions } from "@/features/auth/auth.actions";
import type { Doctor } from "@/features/doctors/doctors.types";
import { getApiErrorMessage } from "@/lib/api/errors";
import { useAppDispatch } from "@/store/hooks";

import {
  getPrescriptionById,
  updatePrescription,
} from "../prescriptions.api";
import { usePrescriptionHistory } from "../prescriptions.history";
import {
  mapDoctorHeaderData,
  mapPatientDetailsData,
  mapPrescriptionToFormValues,
  toUpdatePrescriptionPayload,
  type PrescriptionFormValues,
} from "../prescriptions.form";
import { usePrescriptionPermissions } from "../prescriptions.permissions";
import type {
  Prescription,
  PrescriptionHistoryItem,
} from "../prescriptions.types";
import {
  formatPrescriptionDate,
  getPrescriptionDiagnoses,
  getPrescriptionDoctor,
  getPrescriptionPatient,
  getPrescriptionPatientIdentifier,
  getPrescriptionPublicId,
} from "../prescriptions.utils";
import { PrescriptionHistoryButton } from "./prescription-history-button";
import { PrescriptionHistoryDrawer } from "./prescription-history-drawer";
import {
  PrescriptionBackLink,
  PrescriptionErrorState,
  PrescriptionLoadingState,
} from "./prescription-page-states";
import { PrescriptionForm } from "./prescription-form";

type PrescriptionEditViewProps = {
  prescriptionId: string;
};

type DetailErrorState = {
  message: string;
  publicId: string;
};

export function PrescriptionEditView({
  prescriptionId,
}: PrescriptionEditViewProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { canEdit, canViewDetail } = usePrescriptionPermissions();

  const [prescription, setPrescription] = useState<Prescription | null>(null);
  const [loadedIdentifier, setLoadedIdentifier] = useState(prescriptionId);
  const [doctorDetail, setDoctorDetail] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [pendingSelection, setPendingSelection] = useState<string | null>(null);
  const [detailLoadingPublicId, setDetailLoadingPublicId] = useState<
    string | null
  >(null);
  const [detailError, setDetailError] = useState<DetailErrorState | null>(null);
  const detailRequestRef = useRef(0);
  const detailAbortRef = useRef<AbortController | null>(null);

  const currentPrescriptionPublicId = prescription
    ? getPrescriptionPublicId(prescription) ?? loadedIdentifier
    : null;
  const activeDiagnosis = prescription
    ? getPrescriptionDiagnoses(prescription).join(", ") || null
    : null;
  const historyPatientId = useMemo(
    () => getPrescriptionPatientIdentifier(prescription),
    [prescription],
  );
  const {
    history,
    loading: historyLoading,
    error: historyError,
    canRefresh: canRefreshHistory,
    refresh: refreshHistory,
  } = usePrescriptionHistory({
    patientId: historyPatientId,
    canView: canViewDetail && canEdit,
  });

  const closeHistory = useCallback(() => setHistoryOpen(false), []);

  const loadPrescription = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setDetailError(null);
    setPendingSelection(null);
    setDetailLoadingPublicId(null);

    try {
      const result = await getPrescriptionById(prescriptionId);
      setPrescription(result);
      setLoadedIdentifier(result.publicId?.trim() || prescriptionId);
      setHasUnsavedChanges(false);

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
      setLoadedIdentifier(prescriptionId);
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

  useEffect(() => {
    return () => {
      detailRequestRef.current += 1;
      detailAbortRef.current?.abort();
      detailAbortRef.current = null;
    };
  }, []);

  const loadSelectedPrescription = useCallback(
    async (targetPublicId: string) => {
      detailAbortRef.current?.abort();

      const controller = new AbortController();
      const requestId = ++detailRequestRef.current;
      detailAbortRef.current = controller;

      setDetailLoadingPublicId(targetPublicId);
      setDetailError(null);

      try {
        const result = await getPrescriptionById(
          targetPublicId,
          controller.signal,
        );

        if (
          requestId !== detailRequestRef.current ||
          controller.signal.aborted
        ) {
          return;
        }

        setPrescription(result);
        setLoadedIdentifier(result.publicId?.trim() || targetPublicId);
        setHasUnsavedChanges(false);
        setSubmitError(null);
        setDetailLoadingPublicId(null);

        const doctor = getPrescriptionDoctor(result);

        if (doctor?._id) {
          try {
            const info = await getDoctorById(doctor._id);

            if (
              requestId === detailRequestRef.current &&
              !controller.signal.aborted
            ) {
              setDoctorDetail(info);
            }
          } catch {
            if (
              requestId === detailRequestRef.current &&
              !controller.signal.aborted
            ) {
              setDoctorDetail(null);
            }
          }
        } else {
          setDoctorDetail(null);
        }
      } catch (error) {
        if (
          requestId !== detailRequestRef.current ||
          controller.signal.aborted
        ) {
          return;
        }

        setDetailError({
          message: getApiErrorMessage(error),
          publicId: targetPublicId,
        });
        setDetailLoadingPublicId(null);
      }
    },
    [],
  );

  const requestPrescriptionSelection = useCallback(
    (publicId: string) => {
      if (submitting || loading) {
        return;
      }

      if (!publicId || publicId === currentPrescriptionPublicId) {
        return;
      }

      if (detailLoadingPublicId === publicId) {
        return;
      }

      if (hasUnsavedChanges) {
        setPendingSelection(publicId);
        return;
      }

      void loadSelectedPrescription(publicId);
    },
    [
      currentPrescriptionPublicId,
      detailLoadingPublicId,
      hasUnsavedChanges,
      loadSelectedPrescription,
      loading,
      submitting,
    ],
  );

  const handleSelectHistoryItem = useCallback(
    (item: PrescriptionHistoryItem) => {
      requestPrescriptionSelection(item.publicId);
    },
    [requestPrescriptionSelection],
  );

  const retrySelectedPrescription = useCallback(() => {
    if (!detailError) {
      return;
    }

    requestPrescriptionSelection(detailError.publicId);
  }, [detailError, requestPrescriptionSelection]);

  const initialValues = useMemo(
    () => (prescription ? mapPrescriptionToFormValues(prescription) : null),
    [prescription],
  );

  async function handleSubmit(values: PrescriptionFormValues) {
    if (!prescription || detailLoadingPublicId) {
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const identifier =
        prescription.publicId?.trim() || loadedIdentifier;
      const updated = await updatePrescription(
        identifier,
        toUpdatePrescriptionPayload(values),
      );

      void refreshPermissions(dispatch);

      const targetId = updated.publicId?.trim() || identifier;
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
          consultationFeeConfig={doctorDetail?.consultationFee ?? null}
          prescriptionDate={formatPrescriptionDate(prescription.createdAt)}
          initialValues={initialValues}
          submitting={submitting}
          disabled={detailLoadingPublicId !== null}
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
        currentPrescriptionPublicId={currentPrescriptionPublicId}
        activeDiagnosis={activeDiagnosis}
        loadingPublicId={detailLoadingPublicId}
        detailError={detailError?.message ?? null}
        onRetryDetail={detailError ? retrySelectedPrescription : undefined}
        onSelect={handleSelectHistoryItem}
        disableEscape={pendingSelection !== null}
      />

      <ConfirmDialog
        open={pendingSelection !== null}
        title="Discard unsaved changes?"
        description="You have unsaved changes in this prescription. Loading another visit will replace your edits."
        confirmLabel="Discard & load visit"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={() => {
          const target = pendingSelection;
          setPendingSelection(null);

          if (target) {
            void loadSelectedPrescription(target);
          }
        }}
        onClose={() => setPendingSelection(null)}
      />
    </div>
  );
}
