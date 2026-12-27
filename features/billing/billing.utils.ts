import type {
  BillAppointmentRef,
  BillDoctorRef,
  BillPatientRef,
  BillPrescriptionRef,
  BillSummary,
  BillingStatus,
  PaymentMode,
} from "./billing.types";

export const PAYMENT_MODE_OPTIONS: Array<{
  value: PaymentMode;
  label: string;
}> = [
  { value: "UPI", label: "UPI (gpay.phone pay)" },
  { value: "Cash", label: "Cash (hand to hand)" },
];

function isPopulated<T extends { _id: string }>(
  value: T | string | null | undefined,
): value is T {
  return typeof value === "object" && value !== null;
}

export function getBillPublicId(bill: Pick<BillSummary, "_id" | "publicId">) {
  return bill.publicId?.trim() || bill._id;
}

export function getBillPatient(bill: BillSummary): BillPatientRef | null {
  return isPopulated(bill.patientId) ? bill.patientId : null;
}

export function getBillDoctor(bill: BillSummary): BillDoctorRef | null {
  return isPopulated(bill.doctorId) ? bill.doctorId : null;
}

export function getBillPrescription(
  bill: BillSummary,
): BillPrescriptionRef | null {
  return isPopulated(bill.prescriptionId) ? bill.prescriptionId : null;
}

export function getBillAppointment(
  bill: BillSummary,
): BillAppointmentRef | null {
  return isPopulated(bill.appointmentId) ? bill.appointmentId : null;
}

export function getBillPatientName(bill: BillSummary): string {
  return getBillPatient(bill)?.fullName?.trim() || "Unknown patient";
}

export function getBillPatientMeta(bill: BillSummary): string {
  const patient = getBillPatient(bill);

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

  return parts.join(" • ");
}

export function getBillDoctorName(bill: BillSummary): string {
  const doctor = getBillDoctor(bill);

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

export function getBillDoctorMeta(bill: BillSummary): string {
  const doctor = getBillDoctor(bill);

  if (!doctor) {
    return "";
  }

  const primary = [doctor.specialization?.trim(), doctor.qualification?.trim()]
    .filter(Boolean)
    .join(" • ");

  if (primary) {
    return primary;
  }

  return doctor.registrationNumber?.trim()
    ? `Reg. ${doctor.registrationNumber.trim()}`
    : "";
}

export function getBillPrescriptionIdentifier(bill: BillSummary): string | null {
  const prescription = getBillPrescription(bill);

  if (!prescription) {
    return null;
  }

  return prescription.publicId?.trim() || prescription._id?.trim() || null;
}

export function getConsultationFee(bill: BillSummary): number {
  const value = Number(bill.consultationFees ?? bill.consultationFee);
  return Number.isFinite(value) ? value : 0;
}

export function getConsultationLabel(bill: BillSummary): string {
  if (bill.consultationFeeLabel?.trim()) {
    return bill.consultationFeeLabel.trim();
  }

  return bill.consultationType === "special"
    ? "Special consultation"
    : "Normal consultation";
}

export function formatCurrency(value: number | string | null | undefined): string {
  const amount = Number(value);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatQuantity(value: number | string | null | undefined): string {
  const quantity = Number(value);

  return (Number.isFinite(quantity) ? quantity : 0).toLocaleString("en-IN", {
    maximumFractionDigits: 6,
  });
}

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateLineTotal(quantity: number, unitPrice: number): number {
  if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice)) {
    return 0;
  }

  return roundMoney(Math.max(0, quantity) * Math.max(0, unitPrice));
}

export function formatBillDate(value: string | null | undefined): string {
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

export function formatBillDateTime(value: string | null | undefined): string {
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
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatBillingStatus(status: BillingStatus | string): string {
  if (status === "paid") {
    return "Paid";
  }

  if (status === "draft") {
    return "Draft";
  }

  return status
    ? `${status.charAt(0).toUpperCase()}${status.slice(1)}`
    : "Unknown";
}

export function getBillingStatusBadgeClasses(
  status: BillingStatus | string,
): string {
  if (status === "paid") {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100";
  }

  if (status === "draft") {
    return "bg-amber-50 text-amber-700 ring-1 ring-amber-100";
  }

  return "bg-slate-100 text-slate-600 ring-1 ring-slate-200";
}

export function formatPaymentMode(mode: PaymentMode | string | null): string {
  if (mode === "UPI") {
    return "UPI (gpay.phone pay)";
  }

  if (mode === "Cash") {
    return "Cash (hand to hand)";
  }

  return "Not collected";
}
