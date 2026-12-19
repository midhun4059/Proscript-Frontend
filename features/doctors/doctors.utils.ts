import {
  WEEK_DAYS,
  WEEK_DAY_SHORT_LABELS,
  type WeekDay,
} from "./doctors.constants";
import type {
  Doctor,
  DoctorPayload,
  DoctorUpdatePayload,
  WeeklyAvailability,
} from "./doctors.types";
import type { DoctorFormValues } from "./doctors.validation";

export function formatTimeLabel(value: string): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) {
    return value;
  }

  const hours24 = Number(match[1]);
  const minutes = match[2];
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;

  return `${String(hours12).padStart(2, "0")}:${minutes} ${suffix}`;
}

export function formatInr(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "₹0.00";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatConsultationFee(
  value: number | null | undefined,
): string {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return "Not set";
  }

  return formatInr(value);
}

export function getDoctorPublicId(doctor: Doctor): string {
  return doctor.publicId ?? doctor._id;
}

export function getDoctorUser(doctor: Doctor) {
  if (!doctor.userId || typeof doctor.userId === "string") {
    return null;
  }
  return doctor.userId;
}

export function getDoctorUserName(doctor: Doctor): string {
  return getDoctorUser(doctor)?.fullName ?? "Unknown user";
}

export function getDoctorUserEmail(doctor: Doctor): string {
  return getDoctorUser(doctor)?.email ?? "";
}

export function getDoctorUserRoleName(doctor: Doctor): string {
  const user = getDoctorUser(doctor);
  const role = user?.roleId;
  if (!role || typeof role === "string") {
    return "No role";
  }
  return role.roleName ?? "No role";
}

export function toDoctorPayload(values: DoctorFormValues): DoctorPayload {
  return {
    userId: values.userId.trim(),
    registrationNumber: values.registrationNumber.trim(),
    qualification: values.qualification.trim(),
    specialization: values.specialization.trim(),
    phoneNumber: values.phoneNumber?.trim() || null,
    signatureUrl: values.signatureUrl?.trim() || null,
    consultationFee: {
      normalFee: Number(values.normalFee),
      isSpecialFeeEnabled: values.isSpecialFeeEnabled,
      specialFee: values.isSpecialFeeEnabled
        ? Number(values.specialFee)
        : null,
    },
    weeklyAvailability: values.weeklyAvailability.map((entry) => ({
      day: entry.day,
      isAvailable: true,
      startTime: entry.startTime,
      endTime: entry.endTime,
    })),
  };
}

export function toDoctorUpdatePayload(
  values: DoctorFormValues,
): DoctorUpdatePayload {
  return {
    registrationNumber: values.registrationNumber.trim(),
    qualification: values.qualification.trim(),
    specialization: values.specialization.trim(),
    phoneNumber: values.phoneNumber?.trim() || null,
    signatureUrl: values.signatureUrl?.trim() || null,
    consultationFee: {
      normalFee: Number(values.normalFee),
      isSpecialFeeEnabled: values.isSpecialFeeEnabled,
      specialFee: values.isSpecialFeeEnabled
        ? Number(values.specialFee)
        : null,
    },
    weeklyAvailability: values.weeklyAvailability.map((entry) => ({
      day: entry.day,
      isAvailable: true,
      startTime: entry.startTime,
      endTime: entry.endTime,
    })),
  };
}

export function toDoctorFormValues(doctor: Doctor): DoctorFormValues {
  const user = getDoctorUser(doctor);
  const fee = doctor.consultationFee ?? null;
  const availability = sortWeeklyAvailability(doctor.weeklyAvailability ?? []);

  return {
    userId: user?._id ?? (typeof doctor.userId === "string" ? doctor.userId : ""),
    registrationNumber: doctor.registrationNumber ?? "",
    qualification: doctor.qualification ?? "",
    specialization: doctor.specialization ?? "",
    phoneNumber: doctor.phoneNumber ?? "",
    signatureUrl: doctor.signatureUrl ?? "",
    normalFee:
      fee && Number.isFinite(fee.normalFee) && fee.normalFee > 0
        ? String(fee.normalFee)
        : "",
    isSpecialFeeEnabled: Boolean(fee?.isSpecialFeeEnabled),
    specialFee:
      fee?.isSpecialFeeEnabled && fee.specialFee != null
        ? String(fee.specialFee)
        : "",
    weeklyAvailability: availability.map((entry) => ({
      day: entry.day,
      startTime: entry.startTime,
      endTime: entry.endTime,
    })),
  };
}

export function sortWeeklyAvailability(
  entries: WeeklyAvailability[],
): WeeklyAvailability[] {
  return [...entries].sort(
    (first, second) =>
      WEEK_DAYS.indexOf(first.day) - WEEK_DAYS.indexOf(second.day),
  );
}

export type WeeklyScheduleGroup = {
  daysLabel: string;
  timeLabel: string;
};

// Groups available days (in week order) that share identical timings.
// Consecutive calendar days render as a range ("Mon - Fri"); non-contiguous
// days with the same timings render as a comma list ("Mon, Tue, Thu").
export function buildWeeklyScheduleGroups(
  entries: WeeklyAvailability[] | null | undefined,
): WeeklyScheduleGroup[] {
  const byDay = new Map<WeekDay, WeeklyAvailability>();

  for (const entry of entries ?? []) {
    if (!entry || entry.isAvailable === false) {
      continue;
    }

    if (!WEEK_DAYS.includes(entry.day) || byDay.has(entry.day)) {
      continue;
    }

    byDay.set(entry.day, entry);
  }

  const ordered = WEEK_DAYS.map((day) => byDay.get(day)).filter(
    (entry): entry is WeeklyAvailability => Boolean(entry),
  );

  const runs: WeeklyAvailability[][] = [];

  for (const entry of ordered) {
    const currentRun = runs[runs.length - 1];
    const firstInRun = currentRun?.[0];

    if (
      currentRun &&
      firstInRun &&
      firstInRun.startTime === entry.startTime &&
      firstInRun.endTime === entry.endTime
    ) {
      currentRun.push(entry);
    } else {
      runs.push([entry]);
    }
  }

  return runs.map((run) => {
    const dayIndexes = run.map((entry) => WEEK_DAYS.indexOf(entry.day));
    const isContiguous = dayIndexes.every(
      (value, index) => index === 0 || value === dayIndexes[index - 1] + 1,
    );

    const daysLabel =
      isContiguous && run.length > 1
        ? `${WEEK_DAY_SHORT_LABELS[run[0].day]} - ${WEEK_DAY_SHORT_LABELS[run[run.length - 1].day]}`
        : run.map((entry) => WEEK_DAY_SHORT_LABELS[entry.day]).join(", ");

    return {
      daysLabel,
      timeLabel: `${formatTimeLabel(run[0].startTime)} - ${formatTimeLabel(run[0].endTime)}`,
    };
  });
}

export function isDoctorProfileLinked(doctor: Doctor): boolean {
  if (typeof doctor.userId === "string") {
    return doctor.userId.trim().length > 0;
  }

  return Boolean(doctor.userId && (doctor.userId._id || doctor.userId.fullName));
}

export function hasDoctorSignature(doctor: Doctor): boolean {
  return Boolean(doctor.signatureUrl && doctor.signatureUrl.trim().length > 0);
}

export function getDoctorRoomLabel(doctor: Doctor): string {
  const roomNumber =
    typeof doctor.roomNumber === "string" ? doctor.roomNumber.trim() : "";

  return roomNumber ? `Room ${roomNumber}` : "No room assigned";
}
