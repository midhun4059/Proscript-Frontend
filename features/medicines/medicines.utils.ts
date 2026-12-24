import type { StockItem } from "@/features/stock/stock.types";

import type {
  CreateMedicinePayload,
  Medicine,
  MedicineConsumable,
  MedicineConsumablePayload,
  MedicineResolvedConsumable,
  MedicineStockItemRef,
  UpdateMedicinePayload,
} from "./medicines.types";
import type { MedicineFormValues } from "./medicines.validation";

export function toMedicineStockItemRef(
  stockItem: StockItem,
): MedicineStockItemRef {
  return {
    _id: stockItem._id,
    itemCode: stockItem.itemCode,
    itemName: stockItem.itemName,
    itemCategory: stockItem.itemCategory,
    baseUnit: stockItem.baseUnit,
  };
}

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

export function getMedicineConsumableRef(
  consumable: MedicineConsumable,
): MedicineStockItemRef | null {
  if (
    !consumable.stockItemId ||
    typeof consumable.stockItemId === "string"
  ) {
    return null;
  }

  return consumable.stockItemId;
}

export function getMedicineConsumableStockItemId(
  consumable: MedicineConsumable,
): string {
  return typeof consumable.stockItemId === "string"
    ? consumable.stockItemId
    : consumable.stockItemId._id;
}

export function getMedicineConsumables(
  medicine: Medicine,
): MedicineResolvedConsumable[] {
  return (medicine.consumables ?? []).flatMap((consumable) => {
    const stockItem = getMedicineConsumableRef(consumable);

    if (!stockItem) {
      return [];
    }

    return [
      {
        stockItem,
        quantityPerAdministration: consumable.quantityPerAdministration,
      },
    ];
  });
}

export function formatMedicineType(value: string): string {
  return value.trim().toUpperCase();
}

export function formatMedicineRoute(value: string): string {
  return value.trim().toUpperCase();
}

function toMedicineConsumablePayloads(
  values: MedicineFormValues,
): MedicineConsumablePayload[] {
  if (!values.isAvailableInClinic) {
    return [];
  }

  return values.consumables.map((consumable) => ({
    stockItemId: consumable.stockItemId.trim(),
    quantityPerAdministration: Number(consumable.quantityPerAdministration),
  }));
}

function toOriginalMedicineConsumables(
  medicine: Medicine,
): MedicineConsumablePayload[] {
  return (medicine.consumables ?? []).map((consumable) => ({
    stockItemId: getMedicineConsumableStockItemId(consumable),
    quantityPerAdministration: consumable.quantityPerAdministration,
  }));
}

function areConsumablePayloadsEqual(
  first: MedicineConsumablePayload[],
  second: MedicineConsumablePayload[],
): boolean {
  if (first.length !== second.length) {
    return false;
  }

  return first.every(
    (item, index) =>
      item.stockItemId === second[index].stockItemId &&
      item.quantityPerAdministration ===
        second[index].quantityPerAdministration,
  );
}

export function toMedicineFormValues(medicine: Medicine): MedicineFormValues {
  return {
    medicineName: medicine.medicineName,
    medicineType: medicine.medicineType,
    route: medicine.route,
    isAvailableInClinic: medicine.isAvailableInClinic,
    stockItemId: getMedicineStockItemId(medicine),
    consumables: (medicine.consumables ?? []).map((consumable) => ({
      stockItemId: getMedicineConsumableStockItemId(consumable),
      quantityPerAdministration: String(
        consumable.quantityPerAdministration,
      ),
    })),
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
    consumables: toMedicineConsumablePayloads(values),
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
  const selectedStockItemId = (values.stockItemId ?? "").trim();
  const availabilityChanged =
    values.isAvailableInClinic !== original.isAvailableInClinic;
  const originalConsumables = toOriginalMedicineConsumables(original);
  const nextConsumables = toMedicineConsumablePayloads(values);

  if (medicineName !== original.medicineName) {
    payload.medicineName = medicineName;
  }

  if (medicineType !== original.medicineType) {
    payload.medicineType = medicineType;
  }

  if (route !== original.route) {
    payload.route = route;
  }

  if (availabilityChanged) {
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

  if (values.isAvailableInClinic) {
    if (
      availabilityChanged ||
      !areConsumablePayloadsEqual(nextConsumables, originalConsumables)
    ) {
      payload.consumables = nextConsumables;
    }
  } else if (availabilityChanged && originalConsumables.length > 0) {
    payload.consumables = [];
  }

  return payload;
}
