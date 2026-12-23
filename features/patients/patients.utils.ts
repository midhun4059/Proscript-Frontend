import type { Patient, PatientContact, PatientPayload } from "./patients.types";
import type { PatientContactFormValues, PatientFormValues } from "./patients.validation";

export function getPatientPublicId(
  patient: Pick<Patient, "_id" | "publicId">,
): string {
  const publicId = patient.publicId?.trim();
  return publicId ? publicId : patient._id;
}

export function getPatientAge(patient: Patient): string {
  if (typeof patient.calculatedAge === "number") {
    return String(patient.calculatedAge);
  }
  if (typeof patient.age === "number") {
    return String(patient.age);
  }
  return "-";
}

export function formatDiagnosis(diagnosis?: string[]): string {
  if (!diagnosis || diagnosis.length === 0) {
    return "-";
  }

  return diagnosis.join(", ");
}

function getRelatedPatientId(contact: PatientContact): string {
  const related = contact.relatedPatientId;
  if (!related) return "";
  if (typeof related === "string") return related;
  return related.publicId?.trim() || related._id;
}

export function toContactFormValue(contact: PatientContact): PatientContactFormValues {
  return {
    relatedPatientId: getRelatedPatientId(contact),
    contactName: contact.contactName ?? "",
    relationshipToPatient:
      (contact.relationshipToPatient as PatientContactFormValues["relationshipToPatient"]) ?? "Other",
    phoneNumber: contact.phoneNumber ?? "",
    isPrimary: Boolean(contact.isPrimary),
    canReceiveReminders: Boolean(contact.canReceiveReminders),
    consentForReminders: Boolean(contact.consentForReminders),
  };
}

export function toPatientPayload(values: PatientFormValues): PatientPayload {
  const diagnosis = (values.diagnosis ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  return {
    fullName: values.fullName.trim(),
    dateOfBirth: values.dateOfBirth || null,
    age: values.age?.trim() ? Number(values.age) : null,
    gender: values.gender,
    phoneNumber: values.phoneNumber?.trim() || null,
    address: values.address?.trim() ?? "",
    diagnosis,
    contacts: values.contacts.map((contact) => ({
      ...(contact.relatedPatientId?.trim()
        ? { relatedPatientId: contact.relatedPatientId.trim() }
        : {}),
      contactName: contact.contactName?.trim() ?? "",
      relationshipToPatient: contact.relationshipToPatient,
      phoneNumber: contact.phoneNumber?.trim() || null,
      isPrimary: Boolean(contact.isPrimary),
      canReceiveReminders: Boolean(contact.canReceiveReminders),
      consentForReminders: Boolean(contact.consentForReminders),
    })),
  };
}

export function toPatientFormValues(patient: Patient): PatientFormValues {
  return {
    fullName: patient.fullName ?? "",
    dateOfBirth: patient.dateOfBirth ? patient.dateOfBirth.slice(0, 10) : "",
    age:
      typeof patient.age === "number" && !patient.dateOfBirth
        ? String(patient.age)
        : "",
    gender: patient.gender ?? "Male",
    phoneNumber: patient.phoneNumber ?? "",
    address: patient.address ?? "",
    diagnosis: (patient.diagnosis ?? []).join(", "),
    contacts: (patient.contacts ?? []).map(toContactFormValue),
  };
}

export function isPhoneConflictError(message: string | null): boolean {
  if (!message) return false;
  const value = message.toLowerCase();
  return value.includes("phone") && (value.includes("already") || value.includes("exist") || value.includes("used"));
}
