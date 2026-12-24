import type {
  StockBaseUnit,
  StockItemCategory,
} from "@/features/stock/stock.types";

export type MedicineStockItemRef = {
  _id: string;
  itemCode: string;
  itemName: string;
  itemCategory: StockItemCategory;
  baseUnit: StockBaseUnit;
};

export type MedicineConsumable = {
  stockItemId: MedicineStockItemRef | string;
  quantityPerAdministration: number;
};

export type MedicineConsumablePayload = {
  stockItemId: string;
  quantityPerAdministration: number;
};

export type MedicineResolvedConsumable = {
  stockItem: MedicineStockItemRef;
  quantityPerAdministration: number;
};

export type Medicine = {
  _id: string;
  medicineName: string;
  medicineType: string;
  route: string;
  isAvailableInClinic: boolean;
  /** Populated on GET/PATCH; a raw id string on POST create. */
  stockItemId: MedicineStockItemRef | string | null;
  consumables?: MedicineConsumable[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type MedicinePagination = {
  totalItems: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
};

export type MedicinesListResponse = {
  medicines: Medicine[];
  pagination: MedicinePagination;
};

export type MedicinesQuery = {
  page?: number;
  limit?: number;
  search?: string;
  medicineType?: string;
  isActive?: boolean;
  isAvailableInClinic?: boolean;
};

export type CreateMedicinePayload = {
  medicineName: string;
  medicineType: string;
  route: string;
  isAvailableInClinic: boolean;
  stockItemId: string | null;
  consumables: MedicineConsumablePayload[];
};

export type UpdateMedicinePayload = Partial<CreateMedicinePayload>;

export type MedicineStatusResult = {
  changed: boolean;
  medicine: Medicine;
};

export type MedicineOverview = {
  totalMedicines: number;
  activeMedicines: number;
  inactiveMedicines: number;
  inClinicMedicines: number;
};
