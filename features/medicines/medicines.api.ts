import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";
import { getStockItems } from "@/features/stock/stock.api";
import type { StockItem } from "@/features/stock/stock.types";

import type {
  CreateMedicinePayload,
  Medicine,
  MedicineOverview,
  MedicinesListResponse,
  MedicinesQuery,
  MedicineStatusResult,
  UpdateMedicinePayload,
} from "./medicines.types";

export async function getMedicinesList(
  query: MedicinesQuery = {},
): Promise<MedicinesListResponse> {
  const response = await apiClient.get<ApiEnvelope<MedicinesListResponse>>(
    "/medicines",
    { params: query },
  );

  return response.data.data;
}

export async function getMedicineById(medicineId: string): Promise<Medicine> {
  const response = await apiClient.get<ApiEnvelope<Medicine>>(
    `/medicines/${encodeURIComponent(medicineId)}`,
  );

  return response.data.data;
}

export async function createMedicine(
  payload: CreateMedicinePayload,
): Promise<Medicine> {
  const response = await apiClient.post<ApiEnvelope<Medicine>>(
    "/medicines",
    payload,
  );

  return response.data.data;
}

export async function updateMedicine(
  medicineId: string,
  payload: UpdateMedicinePayload,
): Promise<Medicine> {
  const response = await apiClient.patch<
    ApiEnvelope<Medicine | { changed: boolean; medicine: Medicine }>
  >(`/medicines/${encodeURIComponent(medicineId)}`, payload);

  const data = response.data.data;

  if (data && typeof data === "object" && "medicine" in data) {
    return data.medicine;
  }

  return data;
}

export async function updateMedicineStatus(
  medicineId: string,
  isActive: boolean,
): Promise<Medicine> {
  const response = await apiClient.patch<ApiEnvelope<MedicineStatusResult>>(
    `/medicines/${encodeURIComponent(medicineId)}/status`,
    { isActive },
  );

  return response.data.data.medicine;
}

/**
 * Stock items that can be linked to a medicine. The backend only accepts
 * active stock items with the MEDICINE category.
 */
export async function searchMedicineStockItems(
  search: string,
): Promise<StockItem[]> {
  const result = await getStockItems({
    page: 1,
    limit: 10,
    search,
    isActive: true,
    itemCategory: "MEDICINE",
  });

  return result.stockItems;
}

/**
 * Stock items that can be configured as consumables for a medicine. The
 * backend only accepts active stock items with the CONSUMABLE category.
 */
export async function searchConsumableStockItems(
  search: string,
): Promise<StockItem[]> {
  const result = await getStockItems({
    page: 1,
    limit: 10,
    search,
    isActive: true,
    itemCategory: "CONSUMABLE",
  });

  return result.stockItems;
}

export async function getMedicineOverview(): Promise<MedicineOverview> {
  const response = await apiClient.get<ApiEnvelope<MedicineOverview>>(
    "/medicines/overview",
  );

  return response.data.data;
}
