import type {
  CreateMedicinePayload,
  Medicine,
  MedicineStockItemRef,
  UpdateMedicinePayload,
} from "./medicines.types";
import type { MedicineFormValues } from "./medicines.validation";

export function getMedicineStockItem(
  medicine: Medicine,
): MedicineStockItemRef | null {
  if (!medicine.stockItemId || typeof medicine.stockItemId === "string") {
    return null;
  }

  return medicine.stockItemId;
}

export function getMedicineStockItemId(medicine: Medicine): string {
  if (!medicine.stockItemId) {
    return "";
  }

  return typeof medicine.stockItemId === "string"
    ? medicine.stockItemId
    : medicine.stockItemId._id;
}

export function formatMedicineType(value: string): string {
  return value.trim().toUpperCase();
}

export function formatMedicineRoute(value: string): string {
  return value.trim().toUpperCase();
}

export function toMedicineFormValues(medicine: Medicine): MedicineFormValues {
  return {
    medicineName: medicine.medicineName,
    medicineType: medicine.medicineType,
    route: medicine.route,
    isAvailableInClinic: medicine.isAvailableInClinic,
    stockItemId: getMedicineStockItemId(medicine),
  };
}

export function toCreateMedicinePayload(
  values: MedicineFormValues,
): CreateMedicinePayload {
  return {
    medicineName: values.medicineName.trim(),
    medicineType: formatMedicineType(values.medicineType),
    route: formatMedicineRoute(values.route),
    isAvailableInClinic: values.isAvailableInClinic,
    stockItemId: values.isAvailableInClinic
      ? values.stockItemId || null
      : null,
  };
}

export function toUpdateMedicinePayload(
  values: MedicineFormValues,
  original: Medicine,
): UpdateMedicinePayload {
  const payload: UpdateMedicinePayload = {};
  const medicineName = values.medicineName.trim();
  const medicineType = formatMedicineType(values.medicineType);
  const route = formatMedicineRoute(values.route);
  const originalStockItemId = getMedicineStockItemId(original);
  const selectedStockItemId = values.stockItemId ?? "";

  if (medicineName !== original.medicineName) {
    payload.medicineName = medicineName;
  }

  if (medicineType !== original.medicineType) {
    payload.medicineType = medicineType;
  }

  if (route !== original.route) {
    payload.route = route;
  }

  if (values.isAvailableInClinic !== original.isAvailableInClinic) {
    payload.isAvailableInClinic = values.isAvailableInClinic;
    payload.stockItemId = values.isAvailableInClinic
      ? selectedStockItemId || null
      : null;
  } else if (
    values.isAvailableInClinic &&
    selectedStockItemId !== originalStockItemId
  ) {
    payload.stockItemId = selectedStockItemId || null;
  }

  return payload;
}
