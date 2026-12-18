import { z } from "zod";

import type {
  StockBaseUnit,
  StockItemCategory,
  StockItemForm,
  StockPackUnit,
} from "./stock.types";

export const STOCK_ITEM_CATEGORY_OPTIONS = [
  "MEDICINE",
  "CONSUMABLE",
  "PRODUCT",
] as const satisfies readonly StockItemCategory[];

export const STOCK_ITEM_FORM_OPTIONS = [
  "TABLET",
  "CAPSULE",
  "SYRUP",
  "SUSPENSION",
  "INJECTION",
  "DROPS",
  "CREAM",
  "OINTMENT",
  "POWDER",
  "OTHER",
] as const satisfies readonly StockItemForm[];

export const STOCK_BASE_UNIT_OPTIONS = [
  "TABLET",
  "CAPSULE",
  "ML",
  "GRAM",
  "KG",
  "PIECE",
  "VIAL",
  "AMPOULE",
  "BOTTLE",
  "TUBE",
  "ROLL",
  "UNIT",
] as const satisfies readonly StockBaseUnit[];

export const STOCK_PACK_UNIT_OPTIONS = [
  "STRIP",
  "BOX",
  "BOTTLE",
  "VIAL",
  "AMPOULE",
  "TUBE",
  "ROLL",
  "PACK",
  "PIECE",
  "UNIT",
  "OTHER",
] as const satisfies readonly StockPackUnit[];

function nonNegativeNumberString(message: string) {
  return z
    .string()
    .trim()
    .min(1, "This field is required")
    .refine((value) => {
      const parsed = Number(value);
      return Number.isFinite(parsed) && parsed >= 0;
    }, message);
}

function positiveIntegerString(message: string) {
  return z
    .string()
    .trim()
    .min(1, "This field is required")
    .refine((value) => /^\d+$/.test(value) && Number(value) >= 1, message);
}

export const stockItemFormSchema = z.object({
  itemName: z
    .string()
    .trim()
    .min(2, "Item name must be between 2 and 120 characters")
    .max(120, "Item name must be between 2 and 120 characters"),
  itemCategory: z.enum(STOCK_ITEM_CATEGORY_OPTIONS, {
    message: "Select an item category",
  }),
  itemForm: z.union([z.enum(STOCK_ITEM_FORM_OPTIONS), z.literal("")]),
  baseUnit: z.enum(STOCK_BASE_UNIT_OPTIONS, {
    message: "Select a base unit",
  }),
  reorderLevel: nonNegativeNumberString(
    "Reorder level must be zero or greater",
  ),
});

export type StockItemFormValues = z.infer<typeof stockItemFormSchema>;

export const stockBatchFormSchema = z
  .object({
    stockItemId: z.string().trim().min(1, "Stock item is required"),
    batchNumber: z
      .string()
      .trim()
      .min(1, "Batch number is required")
      .max(100, "Batch number cannot exceed 100 characters"),
    manufacturer: z
      .string()
      .trim()
      .min(1, "Manufacturer is required")
      .max(150, "Manufacturer cannot exceed 150 characters"),
    manufactureDate: z.string().trim().min(1, "Manufacture date is required"),
    expiryDate: z.string().trim().min(1, "Expiry date is required"),
    purchasePrice: nonNegativeNumberString(
      "Purchase price must be zero or greater",
    ),
    sellingPrice: nonNegativeNumberString(
      "Selling price must be zero or greater",
    ),
    receivedPackCount: positiveIntegerString(
      "Received pack count must be a positive integer",
    ),
    packUnit: z.enum(STOCK_PACK_UNIT_OPTIONS, {
      message: "Select a pack unit",
    }),
    unitsPerPack: positiveIntegerString(
      "Units per pack must be a positive integer",
    ),
  })
  .superRefine((values, context) => {
    if (!values.manufactureDate || !values.expiryDate) {
      return;
    }

    const manufactureDate = new Date(values.manufactureDate);
    const expiryDate = new Date(values.expiryDate);

    if (
      Number.isNaN(manufactureDate.getTime()) ||
      Number.isNaN(expiryDate.getTime())
    ) {
      return;
    }

    if (expiryDate.getTime() <= manufactureDate.getTime()) {
      context.addIssue({
        code: "custom",
        path: ["expiryDate"],
        message: "Expiry date must be after manufacture date",
      });
    }
  });

export type StockBatchFormValues = z.infer<typeof stockBatchFormSchema>;
