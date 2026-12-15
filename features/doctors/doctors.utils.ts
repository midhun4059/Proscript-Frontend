import type { Doctor, DoctorPayload, DoctorUpdatePayload } from "./doctors.types";
import type { DoctorFormValues } from "./doctors.validation";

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
  };
}

export function toDoctorUpdatePayload(values: DoctorFormValues): DoctorUpdatePayload {
  return {
    registrationNumber: values.registrationNumber.trim(),
    qualification: values.qualification.trim(),
    specialization: values.specialization.trim(),
    phoneNumber: values.phoneNumber?.trim() || null,
    signatureUrl: values.signatureUrl?.trim() || null,
  };
}

export function toDoctorFormValues(doctor: Doctor): DoctorFormValues {
  const user = getDoctorUser(doctor);
  return {
    userId: user?._id ?? (typeof doctor.userId === "string" ? doctor.userId : ""),
    registrationNumber: doctor.registrationNumber ?? "",
    qualification: doctor.qualification ?? "",
    specialization: doctor.specialization ?? "",
    phoneNumber: doctor.phoneNumber ?? "",
    signatureUrl: doctor.signatureUrl ?? "",
  };
}
