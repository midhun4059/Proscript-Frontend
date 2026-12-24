import type {
  FollowUpStatus,
  Prescription,
  PrescriptionDoctorRef,
  PrescriptionFollowUp,
  PrescriptionPatientRef,
  PrescriptionStatus,
} from "./prescriptions.types";

function isPopulated<T extends { _id: string }>(
  value: T | string | null | undefined,
): value is T {
  return typeof value === "object" && value !== null;
}

export function getPrescriptionPublicId(
  prescription: Prescription,
): string | null {
  const publicId = prescription.publicId?.trim();

  return publicId ? publicId : null;
}

export function getPrescriptionPatient(
  prescription: Prescription,
): PrescriptionPatientRef | null {
  return isPopulated(prescription.patientId) ? prescription.patientId : null;
}

export function getPrescriptionDoctor(
  prescription: Prescription,
): PrescriptionDoctorRef | null {
  return isPopulated(prescription.doctorId) ? prescription.doctorId : null;
}

const PATIENT_PUBLIC_ID_PATTERN =
  /^pat_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MONGO_OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

export function isValidPatientIdentifier(
  value: string | null | undefined,
): value is string {
  const trimmed = value?.trim();

  if (!trimmed) {
    return false;
  }

  return (
    PATIENT_PUBLIC_ID_PATTERN.test(trimmed) ||
    MONGO_OBJECT_ID_PATTERN.test(trimmed)
  );
}

export function getPrescriptionPatientIdentifier(
  prescription: Prescription | null | undefined,
): string | null {
  if (!prescription) {
    return null;
  }

  const patient = prescription.patientId;

  if (typeof patient === "string") {
    const trimmed = patient.trim();
    return isValidPatientIdentifier(trimmed) ? trimmed : null;
  }

  if (!patient) {
    return null;
  }

  const identifier = patient.publicId?.trim() || patient._id?.trim();

  return identifier && isValidPatientIdentifier(identifier)
    ? identifier
    : null;
}

export function getPrescriptionPatientName(prescription: Prescription): string {
  const patient = getPrescriptionPatient(prescription);

  return patient?.fullName?.trim() || "Unknown patient";
}

export function getPrescriptionPatientMeta(prescription: Prescription): string {
  const patient = getPrescriptionPatient(prescription);

  if (!patient) {
    return "";
  }

  const parts: string[] = [];

  if (patient.patientCode?.trim()) {
    parts.push(patient.patientCode.trim());
  }

  if (typeof patient.age === "number" && Number.isFinite(patient.age)) {
    parts.push(`${patient.age} yrs`);
  }

  if (patient.gender?.trim()) {
    parts.push(patient.gender.trim());
  }

  return parts.join(" · ");
}

export function getPrescriptionDoctorName(prescription: Prescription): string {
  const doctor = getPrescriptionDoctor(prescription);

  if (!doctor) {
    return "Unknown doctor";
  }

  if (
    doctor.userId &&
    typeof doctor.userId === "object" &&
    doctor.userId.fullName?.trim()
  ) {
    return doctor.userId.fullName.trim();
  }

  return "Unknown doctor";
}

export function getPrescriptionDoctorMeta(prescription: Prescription): string {
  const doctor = getPrescriptionDoctor(prescription);

  if (!doctor) {
    return "";
  }

  const specialization = doctor.specialization?.trim();
  const qualification = doctor.qualification?.trim();
  const registrationNumber = doctor.registrationNumber?.trim();
  const primary = [specialization, qualification].filter(Boolean).join(" · ");

  if (primary) {
    return primary;
  }

  return registrationNumber ? `Reg. ${registrationNumber}` : "";
}

export function getPrescriptionDiagnoses(prescription: Prescription): string[] {
  return (prescription.diagnosis ?? [])
    .map((item) => item.trim())
    .filter(Boolean);
}

export function getPrescriptionMedicineCounts(prescription: Prescription): {
  medications: number;
  supplements: number;
  total: number;
} {
  const medications = prescription.medications?.length ?? 0;
  const supplements = prescription.supplements?.length ?? 0;

  return {
    medications,
    supplements,
    total: medications + supplements,
  };
}

export function formatPrescriptionItemCount(
  count: number,
  singular: string,
  plural = `${singular}s`,
): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function formatPrescriptionStatus(status: PrescriptionStatus | string): string {
  if (status === "finalized") {
    return "Finalized";
  }

  if (status === "draft") {
    return "Draft";
  }

  return status
    ? `${status.charAt(0).toUpperCase()}${status.slice(1)}`
    : "Unknown";
}

export function getPrescriptionStatusBadgeClasses(
  status: PrescriptionStatus | string,
): string {
  if (status === "finalized") {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100";
  }

  if (status === "draft") {
    return "bg-amber-50 text-amber-700 ring-1 ring-amber-100";
  }

  return "bg-slate-100 text-slate-600 ring-1 ring-slate-200";
}

export function getPrescriptionStatusDotClasses(
  status: PrescriptionStatus | string,
): string {
  if (status === "finalized") {
    return "bg-emerald-500";
  }

  if (status === "draft") {
    return "bg-amber-500";
  }

  return "bg-slate-400";
}

export function getPrescriptionFollowUp(
  prescription: Prescription,
): PrescriptionFollowUp | null {
  return prescription.followUp ?? null;
}

export function formatFollowUpStatus(status: FollowUpStatus | string): string {
  const words = status.replace(/[_-]+/g, " ").trim();

  if (!words) {
    return "Unknown";
  }

  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

export function getFollowUpStatusBadgeClasses(
  status: FollowUpStatus | string,
): string {
  switch (status) {
    case "pending":
      return "bg-amber-50 text-amber-700 ring-1 ring-amber-100";
    case "appointment_created":
      return "bg-sky-50 text-sky-700 ring-1 ring-sky-100";
    case "completed":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100";
    default:
      return "bg-slate-100 text-slate-600 ring-1 ring-slate-200";
  }
}

export function formatPrescriptionDate(
  value: string | null | undefined,
): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function getPrescriptionHistoryDateParts(
  value: string | null | undefined,
): { weekday: string; day: string } {
  if (!value) {
    return { weekday: "—", day: "—" };
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return { weekday: "—", day: "—" };
  }

  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: "Asia/Kolkata",
  })
    .format(date)
    .toUpperCase();

  const day = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);

  return { weekday, day };
}
