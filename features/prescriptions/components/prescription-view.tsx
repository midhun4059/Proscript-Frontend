"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { IndianRupee, Pencil, Stethoscope } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { getDoctorById } from "@/features/appointments/appointments.api";
import type { Doctor } from "@/features/doctors/doctors.types";
import { getApiErrorMessage } from "@/lib/api/errors";

import { getPrescriptionById } from "../prescriptions.api";
import { usePrescriptionHistory } from "../prescriptions.history";
import {
  mapDoctorHeaderData,
  mapPatientDetailsData,
  mapPrescriptionToFormValues,
  PRESCRIPTION_SECTION_KEYS,
  PRESCRIPTION_SECTION_META,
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
import { DoctorHeader } from "./doctor-header";
import { PatientDetailsCard } from "./patient-details-card";
import { PrescriptionHistoryButton } from "./prescription-history-button";
import { PrescriptionHistoryDrawer } from "./prescription-history-drawer";
import {
  PrescriptionBackLink,
  PrescriptionErrorState,
  PrescriptionLoadingState,
} from "./prescription-page-states";
import {
  PrescriptionReadOnlyList,
  PrescriptionReadOnlyMedicineTable,
  PrescriptionReadOnlySection,
} from "./prescription-read-only-section";
import { PrescriptionSectionIcon } from "./prescription-section-icon";

type PrescriptionViewProps = {
  prescriptionId: string;
};

type DetailErrorState = {
  message: string;
  publicId: string;
};

export function PrescriptionView({ prescriptionId }: PrescriptionViewProps) {
  const { canViewDetail, canEdit } = usePrescriptionPermissions();

  const [prescription, setPrescription] = useState<Prescription | null>(null);
  const [loadedIdentifier, setLoadedIdentifier] = useState(prescriptionId);
  const [doctorDetail, setDoctorDetail] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [historyOpen, setHistoryOpen] = useState(false);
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
    canView: canViewDetail,
  });

  const closeHistory = useCallback(() => setHistoryOpen(false), []);

  const loadPrescription = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setDetailError(null);
    setDetailLoadingPublicId(null);

    try {
      const result = await getPrescriptionById(prescriptionId);
      setPrescription(result);
      setLoadedIdentifier(result.publicId?.trim() || prescriptionId);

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
    if (!canViewDetail) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the prescription for the read-only view.
    void loadPrescription();
  }, [canViewDetail, loadPrescription, reloadKey]);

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

  const handleSelectHistoryItem = useCallback(
    (item: PrescriptionHistoryItem) => {
      if (!item.publicId || item.publicId === currentPrescriptionPublicId) {
        return;
      }

      if (detailLoadingPublicId === item.publicId) {
        return;
      }

      void loadSelectedPrescription(item.publicId);
    },
    [
      currentPrescriptionPublicId,
      detailLoadingPublicId,
      loadSelectedPrescription,
    ],
  );

  const retrySelectedPrescription = useCallback(() => {
    if (!detailError) {
      return;
    }

    void loadSelectedPrescription(detailError.publicId);
  }, [detailError, loadSelectedPrescription]);

  const formValues = useMemo(
    () => (prescription ? mapPrescriptionToFormValues(prescription) : null),
    [prescription],
  );

  if (!canViewDetail) {
    return (
      <div className="space-y-4 lg:space-y-5">
        <PrescriptionBackLink />
        <AccessDeniedCard
          title="Viewing prescriptions is not enabled for your role"
          description="Your role does not include the prescription view component permission."
          backHref="/prescription"
          backLabel="Back to prescriptions"
        />
      </div>
    );
  }

  const publicId = prescription?.publicId?.trim() || loadedIdentifier;
  const historyButtonDisabled = loading;

  return (
    <div className="space-y-4 lg:space-y-5">
      <div
        inert={historyOpen ? true : undefined}
        className="space-y-4 lg:space-y-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <PrescriptionBackLink />
          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <PrescriptionHistoryButton
              open={historyOpen}
              onToggle={() => setHistoryOpen((current) => !current)}
              disabled={historyButtonDisabled}
            />
            {canEdit && prescription ? (
              <Link
                href={
                  `/prescription/${encodeURIComponent(publicId)}/edit` as Route
                }
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#155EEF] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#004EEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30"
              >
                <Pencil className="size-4" aria-hidden="true" />
                Edit Prescription
              </Link>
            ) : null}
          </div>
        </div>

        {loading ? (
        <PrescriptionLoadingState />
      ) : !prescription || !formValues ? (
        <PrescriptionErrorState
          message={loadError ?? "This prescription could not be loaded."}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : (
        <>
          <DoctorHeader
            doctor={mapDoctorHeaderData(
              getPrescriptionDoctor(prescription),
              doctorDetail,
            )}
          />
          <PatientDetailsCard
            patient={mapPatientDetailsData(
              getPrescriptionPatient(prescription),
            )}
            prescriptionDate={formatPrescriptionDate(prescription.createdAt)}
          />

          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white px-5 py-4 shadow-sm shadow-slate-900/[0.03] sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#155EEF]">
                <Stethoscope className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
                  Consultation Fee
                </p>
                <p className="mt-0.5 text-[15px] font-semibold text-[#172B4D]">
                  {prescription.consultationFeeSnapshot?.label ||
                    (prescription.consultationType === "special"
                      ? "Special consultation"
                      : "Normal consultation")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F8FF] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#155EEF] ring-1 ring-[#D6E4FF]">
                {prescription.consultationType === "special"
                  ? "Special"
                  : "Normal"}
              </span>
              <span className="inline-flex items-center gap-1 text-[22px] font-bold tracking-tight text-[#153E75]">
                <IndianRupee className="size-4.5" aria-hidden="true" />
                {new Intl.NumberFormat("en-IN", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 2,
                }).format(
                  Number(prescription.consultationFeeSnapshot?.amount) || 0,
                )}
              </span>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
            {PRESCRIPTION_SECTION_KEYS.map((key) => {
              const meta = PRESCRIPTION_SECTION_META[key];
              const fullWidthClass = meta.fullWidth ? "lg:col-span-2" : "";

              if (key === "medications" || key === "supplements") {
                return (
                  <PrescriptionReadOnlySection
                    key={key}
                    title={meta.label}
                    icon={<PrescriptionSectionIcon sectionKey={key} />}
                    className={fullWidthClass}
                  >
                    <PrescriptionReadOnlyMedicineTable
                      rows={formValues[key]}
                    />
                  </PrescriptionReadOnlySection>
                );
              }

              return (
                <PrescriptionReadOnlySection
                  key={key}
                  title={meta.label}
                  icon={<PrescriptionSectionIcon sectionKey={key} />}
                  className={fullWidthClass}
                >
                  <PrescriptionReadOnlyList
                    items={formValues[key]}
                    richText={meta.kind === "rich"}
                  />
                </PrescriptionReadOnlySection>
              );
            })}
          </div>
        </>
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
      />
    </div>
  );
}
