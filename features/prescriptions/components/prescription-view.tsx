"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import { Pencil } from "lucide-react";

import { AccessDeniedCard } from "@/components/ui/access-denied-card";
import { getDoctorById } from "@/features/appointments/appointments.api";
import type { Doctor } from "@/features/doctors/doctors.types";
import { getApiErrorMessage } from "@/lib/api/errors";

import { getPrescriptionById } from "../prescriptions.api";
import {
  mapDoctorHeaderData,
  mapPatientDetailsData,
  mapPrescriptionToFormValues,
  PRESCRIPTION_SECTION_KEYS,
  PRESCRIPTION_SECTION_META,
} from "../prescriptions.form";
import { usePrescriptionPermissions } from "../prescriptions.permissions";
import type { Prescription } from "../prescriptions.types";
import {
  formatPrescriptionDate,
  getPrescriptionDoctor,
  getPrescriptionPatient,
} from "../prescriptions.utils";
import { DoctorHeader } from "./doctor-header";
import { PatientDetailsCard } from "./patient-details-card";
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

export function PrescriptionView({ prescriptionId }: PrescriptionViewProps) {
  const { canViewDetail, canEdit } = usePrescriptionPermissions();

  const [prescription, setPrescription] = useState<Prescription | null>(null);
  const [doctorDetail, setDoctorDetail] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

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
    if (!canViewDetail) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the prescription for the read-only view.
    void loadPrescription();
  }, [canViewDetail, loadPrescription, reloadKey]);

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

  const publicId = prescription?.publicId?.trim() || prescriptionId;

  return (
    <div className="space-y-4 lg:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PrescriptionBackLink />
        {canEdit && prescription ? (
          <Link
            href={
              `/prescription/${encodeURIComponent(publicId)}/edit` as Route
            }
            className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-xl bg-[#155EEF] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#004EEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#155EEF]/30 sm:self-auto"
          >
            <Pencil className="size-4" aria-hidden="true" />
            Edit Prescription
          </Link>
        ) : null}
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
  );
}
