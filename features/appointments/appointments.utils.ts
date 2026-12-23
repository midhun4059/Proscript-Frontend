import type {
  Appointment,
  AppointmentSeverity,
  AppointmentStatus,
  CreateAppointmentPayload,
  UpdateAppointmentPayload,
} from "./appointments.types";
import styles from "./appointments-colors.module.css";
import {
  APPOINTMENT_SEVERITY_OPTIONS,
  type AppointmentFormValues,
} from "./appointments.validation";

export function getAppointmentPublicId(
  appointment: Pick<Appointment, "_id" | "publicId">,
): string {
  const publicId = appointment.publicId?.trim();
  return publicId ? publicId : appointment._id;
}

export function getAppointmentPatientName(appointment: Appointment): string {
  return appointment.patientId?.fullName ?? "Unknown patient";
}

export function getAppointmentPatientPhone(appointment: Appointment): string {
  return appointment.patientId?.phoneNumber ?? "-";
}

export function getAppointmentDoctorName(appointment: Appointment): string {
  const doctor = appointment.doctorId;
  const user = doctor?.userId;
  if (user && typeof user === "object") {
    return user.fullName ?? "Unknown doctor";
  }
  return "Unknown doctor";
}

export function getAppointmentDoctorId(appointment: Appointment): string {
  return appointment.doctorId?._id ?? "";
}

export function getAppointmentPatientId(appointment: Appointment): string {
  return appointment.patientId?._id ?? "";
}

export function formatAppointmentDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatAppointmentDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatAppointmentTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  })
    .format(date)
    .toUpperCase()
    .replace(/\s+/g, " ");
}

export function formatIstCalendarDate(value: string): string {
  if (!value) return "-";
  const date = new Date(`${value}T00:00:00+05:30`);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatTwelveHourTime(value: string): string {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return value || "-";
  const [hourText, minute] = value.split(":");
  const hour = Number(hourText);
  const suffix = hour >= 12 ? "PM" : "AM";
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  return `${twelve}:${minute} ${suffix}`;
}

export function getIstDateInputValue(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function toDateInputValue(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return "";
  return getIstDateInputValue(date);
}

export function toTimeInputValue(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("hour")}:${get("minute")}`;
}

export function getSeverityFromRating(
  rating?: number | null,
): AppointmentSeverity {
  if (rating === null || rating === undefined) return "";
  if (rating <= 3) return "mild";
  if (rating <= 7) return "moderate";
  return "severe";
}

export function getSeverityLabel(rating?: number | null): string {
  const severity = getSeverityFromRating(rating);
  if (!severity) return "Not set";
  return (
    APPOINTMENT_SEVERITY_OPTIONS.find((option) => option.value === severity)
      ?.label ?? "Not set"
  );
}

export function getSeverityClasses(rating?: number | null): string {
  const severity = getSeverityFromRating(rating);
  if (severity === "mild") {
    return `${styles.severityPill} ${styles.severityMild}`;
  }
  if (severity === "moderate") {
    return `${styles.severityPill} ${styles.severityModerate}`;
  }
  if (severity === "severe") {
    return `${styles.severityPill} ${styles.severitySevere}`;
  }
  return `${styles.severityPill} ${styles.severityNone}`;
}

export function getStatusDotClass(status: AppointmentStatus | string): string {
  switch (status) {
    case "Scheduled":
      return styles.dotScheduled;
    case "Arrived":
      return styles.dotArrived;
    case "In Consultation":
      return styles.dotInConsultation;
    case "Completed":
      return styles.dotCompleted;
    case "Cancelled":
      return styles.dotCancelled;
    case "No Show":
      return styles.dotNoShow;
    case "Rescheduled":
      return styles.dotRescheduled;
    default:
      return styles.dotDefault;
  }
}

export function getStatusClasses(status: AppointmentStatus | string): string {
  switch (status) {
    case "Scheduled":
      return `${styles.statusPill} ${styles.statusScheduled}`;
    case "Arrived":
      return `${styles.statusPill} ${styles.statusArrived}`;
    case "In Consultation":
      return `${styles.statusPill} ${styles.statusInConsultation}`;
    case "Completed":
      return `${styles.statusPill} ${styles.statusCompleted}`;
    case "Cancelled":
      return `${styles.statusPill} ${styles.statusCancelled}`;
    case "No Show":
      return `${styles.statusPill} ${styles.statusNoShow}`;
    case "Rescheduled":
      return `${styles.statusPill} ${styles.statusRescheduled}`;
    default:
      return `${styles.statusPill} ${styles.statusDefault}`;
  }
}

export function isTerminalAppointmentStatus(
  status: AppointmentStatus | string,
): boolean {
  return ["Completed", "Cancelled", "No Show", "Rescheduled"].includes(
    status,
  );
}

export function isAppointmentActive(
  status: AppointmentStatus | string,
): boolean {
  return !isTerminalAppointmentStatus(status);
}

export function toAppointmentFormValues(
  appointment: Appointment,
): AppointmentFormValues {
  return {
    patientId: getAppointmentPatientId(appointment),
    doctorId: getAppointmentDoctorId(appointment),
    appointmentDate: toDateInputValue(appointment.appointmentDateTime),
    appointmentTime: toTimeInputValue(appointment.appointmentDateTime),
    appointmentType: appointment.appointmentType,
    disease: appointment.disease ?? "",
    severity: getSeverityFromRating(appointment.severityRating),
    appointmentStatus: appointment.appointmentStatus,
  };
}

export function toCreateAppointmentPayload(
  values: AppointmentFormValues,
): CreateAppointmentPayload {
  const severity = APPOINTMENT_SEVERITY_OPTIONS.find(
    (option) => option.value === values.severity,
  );

  return {
    patientId: values.patientId,
    doctorId: values.doctorId,
    appointmentDate: values.appointmentDate,
    appointmentTime: values.appointmentTime,
    appointmentType: values.appointmentType,
    disease: values.disease?.trim() ?? "",
    severityRating: severity?.rating ?? null,
  };
}

export function toUpdateAppointmentPayload(
  values: AppointmentFormValues,
): UpdateAppointmentPayload {
  return toCreateAppointmentPayload(values);
}
