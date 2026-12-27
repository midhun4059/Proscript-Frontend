import type {
  ConsultationFeeConfig,
  ConsultationType,
  CreatePrescriptionPayload,
  Prescription,
  PrescriptionMedicineItem,
  PrescriptionMedicinePayload,
  UpdatePrescriptionPayload,
} from "./prescriptions.types";

export const MAX_PRESCRIPTION_STRING_ITEMS = 50;
export const MAX_PRESCRIPTION_STRING_LENGTH = 500;
export const MAX_PRESCRIPTION_MEDICINE_ROWS = 100;
export const MAX_DURATION_DAYS = 365;
export const MAX_DOSE_LENGTH = 100;
export const MAX_FREQUENCY_LENGTH = 200;
export const MAX_REMARKS_LENGTH = 500;

export const DOSE_UNIT_OPTIONS = [
  "mg",
  "mcg",
  "g",
  "ml",
  "L",
  "IU",
  "units",
  "drops",
  "tablet",
  "tablets",
  "capsule",
  "capsules",
  "puff",
  "puffs",
  "sachet",
  "tsp",
  "tbsp",
  "%",
] as const;

export const PRESCRIPTION_SECTION_KEYS = [
  "notes",
  "diagnosis",
  "medications",
  "investigations",
  "radiology",
  "supplements",
  "consultations",
  "generalAdvice",
] as const;

export type PrescriptionSectionKey = (typeof PRESCRIPTION_SECTION_KEYS)[number];

export type MedicineTableSectionKey = "medications" | "supplements";

export type SimplePrescriptionSectionKey = Exclude<
  PrescriptionSectionKey,
  MedicineTableSectionKey
>;

export type RichPrescriptionSectionKey =
  | "notes"
  | "consultations"
  | "generalAdvice";

export type PrescriptionSectionKind =
  | "simple"
  | "rich"
  | "medications"
  | "supplements";

export type PrescriptionSectionMeta = {
  label: string;
  kind: PrescriptionSectionKind;
  fullWidth: boolean;
  placeholder: string;
};

export const PRESCRIPTION_SECTION_META: Record<
  PrescriptionSectionKey,
  PrescriptionSectionMeta
> = {
  notes: {
    label: "Notes",
    kind: "rich",
    fullWidth: false,
    placeholder: "Type a note...",
  },
  diagnosis: {
    label: "Diagnosis",
    kind: "simple",
    fullWidth: false,
    placeholder: "Enter diagnosis",
  },
  medications: {
    label: "Medications",
    kind: "medications",
    fullWidth: true,
    placeholder: "",
  },
  investigations: {
    label: "Lab Investigations",
    kind: "simple",
    fullWidth: false,
    placeholder: "Add lab investigation",
  },
  radiology: {
    label: "Radiology Investigations",
    kind: "simple",
    fullWidth: false,
    placeholder: "Add radiology investigation",
  },
  supplements: {
    label: "Supplements",
    kind: "supplements",
    fullWidth: true,
    placeholder: "",
  },
  consultations: {
    label: "Consultation",
    kind: "rich",
    fullWidth: true,
    placeholder: "Add consultation note...",
  },
  generalAdvice: {
    label: "General Advice",
    kind: "rich",
    fullWidth: true,
    placeholder: "Add general advice...",
  },
};

export const STRING_SECTION_KEYS: SimplePrescriptionSectionKey[] = [
  "notes",
  "diagnosis",
  "investigations",
  "radiology",
  "consultations",
  "generalAdvice",
];

export const RICH_TEXT_SECTION_KEYS: RichPrescriptionSectionKey[] = [
  "notes",
  "consultations",
  "generalAdvice",
];

export type MedicineRowDraft = {
  /** Stable client-side key for React lists and error maps. */
  key: string;
  /** Embedded item id when editing an existing prescription row. */
  _id?: string;
  medicineId: string;
  medicineName: string;
  medicineMeta?: string;
  doseAmount: string;
  doseUnit: string;
  frequency: string;
  durationDays: string;
  remarks: string;
};

export type MedicineRowErrors = Partial<
  Record<"medicineId" | "doseAmount" | "frequency" | "durationDays" | "remarks", boolean>
>;

export type MedicineRowErrorMap = Record<string, MedicineRowErrors>;

export type TableRowErrorState = Record<
  MedicineTableSectionKey,
  MedicineRowErrorMap
>;

export type ConsultationFeeOption = {
  type: ConsultationType;
  label: string;
  amount: number;
  available: boolean;
  helper: string;
};

function toFeeAmount(value: number | null | undefined): number {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    return 0;
  }

  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Builds the consultation fee choices available for a doctor. Special
 * consultation is only selectable when the doctor has enabled it.
 */
export function getConsultationFeeOptions(
  config: ConsultationFeeConfig | null | undefined,
): ConsultationFeeOption[] {
  const normalAmount = toFeeAmount(config?.normalFee);
  const specialFee = toFeeAmount(config?.specialFee);
  const specialEnabled = config?.isSpecialFeeEnabled === true;

  return [
    {
      type: "normal",
      label: "Normal consultation",
      amount: normalAmount,
      available: true,
      helper: "Standard consultation fee for this doctor.",
    },
    {
      type: "special",
      label: "Special consultation",
      amount: specialFee,
      available: specialEnabled,
      helper: specialEnabled
        ? "Priority / special consultation fee."
        : "Special consultation is not enabled for this doctor.",
    },
  ];
}

export type PrescriptionFormValues = {
  notes: string[];
  diagnosis: string[];
  investigations: string[];
  radiology: string[];
  consultations: string[];
  generalAdvice: string[];
  medications: MedicineRowDraft[];
  supplements: MedicineRowDraft[];
  consultationType: ConsultationType;
};

export type PrescriptionDrafts = Record<SimplePrescriptionSectionKey, string>;

export type PrescriptionFormValidationResult = {
  valid: boolean;
  message: string | null;
  rowErrors: TableRowErrorState;
};

export type PrescriptionDoctorHeaderData = {
  fullName: string;
  qualification: string;
  specialization: string;
  registrationNumber: string;
  phoneNumber: string;
  roomNumber: string;
  email: string;
};

export type PrescriptionPatientDetailsData = {
  fullName: string;
  phoneNumber: string;
  age: string;
  gender: string;
};

export type DoctorLike = {
  qualification?: string | null;
  specialization?: string | null;
  registrationNumber?: string | null;
  phoneNumber?: string | null;
  roomNumber?: string | null;
  userId?: { fullName?: string | null; email?: string | null } | string | null;
  consultationFee?: ConsultationFeeConfig | null;
};

export type PatientLike = {
  fullName?: string | null;
  phoneNumber?: string | null;
  age?: number | null;
  gender?: string | null;
};

export type SelectedMedicineOption = {
  _id: string;
  medicineName?: string | null;
  medicineType?: string | null;
  route?: string | null;
};

export type ResolvedMedicinePackage = {
  packageId: string;
  packageName: string;
  medicines: SelectedMedicineOption[];
};

let medicineRowSequence = 0;

export function createMedicineRowKey(): string {
  medicineRowSequence += 1;

  return `medicine-row-${Date.now()}-${medicineRowSequence}`;
}

export function createEmptyPrescriptionDrafts(): PrescriptionDrafts {
  return {
    notes: "",
    diagnosis: "",
    investigations: "",
    radiology: "",
    consultations: "",
    generalAdvice: "",
  };
}

export function createEmptyPrescriptionFormValues(): PrescriptionFormValues {
  return {
    notes: [],
    diagnosis: [],
    investigations: [],
    radiology: [],
    consultations: [],
    generalAdvice: [],
    medications: [],
    supplements: [],
    consultationType: "normal",
  };
}

export function createEmptyMedicineRow(): MedicineRowDraft {
  return {
    key: createMedicineRowKey(),
    medicineId: "",
    medicineName: "",
    medicineMeta: "",
    doseAmount: "",
    doseUnit: "",
    frequency: "",
    durationDays: "",
    remarks: "",
  };
}

export function createMedicineRowFromMedicine(
  medicine: SelectedMedicineOption,
): MedicineRowDraft {
  return {
    key: createMedicineRowKey(),
    medicineId: medicine._id,
    medicineName: medicine.medicineName?.trim() || "Medicine",
    medicineMeta: [medicine.medicineType, medicine.route]
      .map((value) => value?.trim())
      .filter(Boolean)
      .join(" · "),
    doseAmount: "",
    doseUnit: "",
    frequency: "",
    durationDays: "",
    remarks: "",
  };
}

export function splitDose(dose: string | null | undefined): {
  doseAmount: string;
  doseUnit: string;
} {
  const trimmed = (dose ?? "").trim();

  if (!trimmed) {
    return { doseAmount: "", doseUnit: "" };
  }

  const match = /^(.*?)\s*([A-Za-zµ%]+)$/.exec(trimmed);

  if (match) {
    const doseAmount = match[1].trim();
    const rawUnit = match[2];

    if (doseAmount) {
      const knownUnit = DOSE_UNIT_OPTIONS.find(
        (option) => option.toLowerCase() === rawUnit.toLowerCase(),
      );

      if (knownUnit) {
        return { doseAmount, doseUnit: knownUnit };
      }

      if (/^[A-Za-zµ%]{1,8}$/.test(rawUnit)) {
        return { doseAmount, doseUnit: rawUnit };
      }
    }
  }

  return { doseAmount: trimmed, doseUnit: "" };
}

export function combineDose(amount: string, unit: string): string {
  return [amount.trim(), unit.trim()].filter(Boolean).join(" ");
}

export function parseDurationDays(value: string): number | null {
  const trimmed = value.trim();

  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const days = Number(trimmed);

  if (
    !Number.isInteger(days) ||
    days < 1 ||
    days > MAX_DURATION_DAYS
  ) {
    return null;
  }

  return days;
}

function normalizeStringList(values: string[] | undefined): string[] {
  if (!Array.isArray(values)) {
    return [];
  }

  return values
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter(Boolean);
}

function mapEmbeddedItemToRow(
  item: PrescriptionMedicineItem,
): MedicineRowDraft {
  const medicine =
    item.medicineId && typeof item.medicineId === "object"
      ? item.medicineId
      : null;
  const medicineId =
    medicine?._id ??
    (typeof item.medicineId === "string" ? item.medicineId : "");
  const { doseAmount, doseUnit } = splitDose(item.dose);
  const medicineMeta = [
    medicine?.medicineType?.trim(),
    medicine?.route?.trim(),
  ].filter(Boolean);

  return {
    key: createMedicineRowKey(),
    ...(item._id ? { _id: item._id } : {}),
    medicineId,
    medicineName:
      medicine?.medicineName?.trim() || (medicineId ? "Medicine" : ""),
    medicineMeta: medicineMeta.join(" · "),
    doseAmount,
    doseUnit,
    frequency: item.frequency ?? "",
    durationDays:
      typeof item.durationDays === "number" &&
      Number.isFinite(item.durationDays)
        ? String(item.durationDays)
        : "",
    remarks: item.remarks ?? "",
  };
}

export function mapPrescriptionToFormValues(
  prescription: Prescription,
): PrescriptionFormValues {
  return {
    notes: normalizeStringList(prescription.notes),
    diagnosis: normalizeStringList(prescription.diagnosis),
    investigations: normalizeStringList(prescription.investigations),
    radiology: normalizeStringList(prescription.radiology),
    consultations: normalizeStringList(prescription.consultations),
    generalAdvice: normalizeStringList(prescription.generalAdvice),
    medications: (prescription.medications ?? []).map(mapEmbeddedItemToRow),
    supplements: (prescription.supplements ?? []).map(mapEmbeddedItemToRow),
    consultationType:
      prescription.consultationType === "special" ? "special" : "normal",
  };
}

function toMedicinePayloadItem(
  row: MedicineRowDraft,
): PrescriptionMedicinePayload {
  const payload: PrescriptionMedicinePayload = {
    medicineId: row.medicineId,
    dose: combineDose(row.doseAmount, row.doseUnit),
    frequency: row.frequency.trim(),
    durationDays: parseDurationDays(row.durationDays) ?? 0,
    remarks: row.remarks.trim(),
  };

  if (row._id) {
    payload._id = row._id;
  }

  return payload;
}

function trimStringList(items: string[]): string[] {
  return items.map((item) => item.trim()).filter(Boolean);
}

export type PrescriptionFieldsPayload = Pick<
  CreatePrescriptionPayload,
  | "notes"
  | "diagnosis"
  | "investigations"
  | "radiology"
  | "consultations"
  | "generalAdvice"
  | "medications"
  | "supplements"
  | "consultationType"
>;

export function buildPrescriptionFieldsPayload(
  values: PrescriptionFormValues,
): PrescriptionFieldsPayload {
  return {
    notes: trimStringList(values.notes),
    diagnosis: trimStringList(values.diagnosis),
    investigations: trimStringList(values.investigations),
    radiology: trimStringList(values.radiology),
    consultations: trimStringList(values.consultations),
    generalAdvice: trimStringList(values.generalAdvice),
    medications: values.medications.map(toMedicinePayloadItem),
    supplements: values.supplements.map(toMedicinePayloadItem),
    consultationType: values.consultationType,
  };
}

export function toCreatePrescriptionPayload(
  context: {
    patientId: string;
    doctorId: string;
    appointmentId: string;
  },
  values: PrescriptionFormValues,
): CreatePrescriptionPayload {
  return {
    patientId: context.patientId,
    doctorId: context.doctorId,
    appointmentId: context.appointmentId,
    ...buildPrescriptionFieldsPayload(values),
    prescriptionStatus: "finalized",
  };
}

export function toUpdatePrescriptionPayload(
  values: PrescriptionFormValues,
): UpdatePrescriptionPayload {
  return buildPrescriptionFieldsPayload(values);
}

function validateMedicineRows(
  section: MedicineTableSectionKey,
  rows: MedicineRowDraft[],
  errors: MedicineRowErrorMap,
): string | null {
  const label = section === "medications" ? "Medication" : "Supplement";

  if (rows.length > MAX_PRESCRIPTION_MEDICINE_ROWS) {
    return `${label} rows cannot exceed ${MAX_PRESCRIPTION_MEDICINE_ROWS}.`;
  }

  let firstMessage: string | null = null;

  rows.forEach((row, index) => {
    const rowError: MedicineRowErrors = {};
    const dose = combineDose(row.doseAmount, row.doseUnit);

    if (!row.medicineId.trim()) {
      rowError.medicineId = true;
      firstMessage ??= `${label} row ${index + 1}: select a medicine.`;
    }

    if (!row.doseAmount.trim() || dose.length > MAX_DOSE_LENGTH) {
      rowError.doseAmount = true;
      firstMessage ??= !row.doseAmount.trim()
        ? `${label} row ${index + 1}: enter a dose.`
        : `${label} row ${index + 1}: dose cannot exceed ${MAX_DOSE_LENGTH} characters.`;
    }

    if (
      !row.frequency.trim() ||
      row.frequency.trim().length > MAX_FREQUENCY_LENGTH
    ) {
      rowError.frequency = true;
      firstMessage ??= !row.frequency.trim()
        ? `${label} row ${index + 1}: enter frequency.`
        : `${label} row ${index + 1}: frequency cannot exceed ${MAX_FREQUENCY_LENGTH} characters.`;
    }

    if (parseDurationDays(row.durationDays) === null) {
      rowError.durationDays = true;
      firstMessage ??= `${label} row ${index + 1}: enter days as a whole number between 1 and ${MAX_DURATION_DAYS}.`;
    }

    if (row.remarks.trim().length > MAX_REMARKS_LENGTH) {
      rowError.remarks = true;
      firstMessage ??= `${label} row ${index + 1}: remarks cannot exceed ${MAX_REMARKS_LENGTH} characters.`;
    }

    if (Object.keys(rowError).length > 0) {
      errors[row.key] = rowError;
    }
  });

  return firstMessage;
}

export function validatePrescriptionFormValues(
  values: PrescriptionFormValues,
  consultationOptions: ConsultationFeeOption[] = getConsultationFeeOptions(null),
): PrescriptionFormValidationResult {
  const rowErrors: TableRowErrorState = {
    medications: {},
    supplements: {},
  };
  let message: string | null = null;

  if (values.consultationType === "special") {
    const specialOption = consultationOptions.find(
      (option) => option.type === "special",
    );

    if (!specialOption?.available) {
      message =
        "Special consultation is not enabled for this doctor. Select Normal consultation.";
    }
  }

  STRING_SECTION_KEYS.forEach((key) => {
    if (message) return;

    const label = PRESCRIPTION_SECTION_META[key].label;
    const items = values[key];

    if (items.length > MAX_PRESCRIPTION_STRING_ITEMS) {
      message = `${label} cannot contain more than ${MAX_PRESCRIPTION_STRING_ITEMS} items.`;
      return;
    }

    for (const item of items) {
      if (!item.trim()) {
        message = `${label} contains an empty entry. Remove it and try again.`;
        return;
      }

      if (item.trim().length > MAX_PRESCRIPTION_STRING_LENGTH) {
        message = `${label} entries cannot exceed ${MAX_PRESCRIPTION_STRING_LENGTH} characters.`;
        return;
      }
    }
  });

  if (!message) {
    message = validateMedicineRows(
      "medications",
      values.medications,
      rowErrors.medications,
    );
  }

  if (!message) {
    message = validateMedicineRows(
      "supplements",
      values.supplements,
      rowErrors.supplements,
    );
  }

  return {
    valid: message === null,
    message,
    rowErrors,
  };
}

export function mapDoctorHeaderData(
  doctor: DoctorLike | null | undefined,
  detail?: DoctorLike | null,
): PrescriptionDoctorHeaderData {
  const primaryUser =
    doctor?.userId && typeof doctor.userId === "object" ? doctor.userId : null;
  const detailUser =
    detail?.userId && typeof detail.userId === "object" ? detail.userId : null;

  return {
    fullName: (primaryUser?.fullName ?? detailUser?.fullName ?? "").trim(),
    qualification: (detail?.qualification ?? doctor?.qualification ?? "").trim(),
    specialization: (
      detail?.specialization ?? doctor?.specialization ?? ""
    ).trim(),
    registrationNumber: (
      detail?.registrationNumber ??
      doctor?.registrationNumber ??
      ""
    ).trim(),
    phoneNumber: (detail?.phoneNumber ?? doctor?.phoneNumber ?? "").trim(),
    roomNumber: (detail?.roomNumber ?? doctor?.roomNumber ?? "").trim(),
    email: (primaryUser?.email ?? detailUser?.email ?? "").trim(),
  };
}

export function mapPatientDetailsData(
  patient: PatientLike | null | undefined,
): PrescriptionPatientDetailsData {
  const age = patient?.age;

  return {
    fullName: (patient?.fullName ?? "").trim(),
    phoneNumber: (patient?.phoneNumber ?? "").trim(),
    age:
      typeof age === "number" && Number.isFinite(age)
        ? `${age} yrs`
        : "",
    gender: (patient?.gender ?? "").trim(),
  };
}

export function formatTodayPrescriptionDate(): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}
