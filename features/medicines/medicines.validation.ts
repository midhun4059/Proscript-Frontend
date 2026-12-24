import { z } from "zod";

/**
 * Suggestions only — the backend stores medicine type and route as free-form
 * uppercase strings, so the form still accepts any value the clinic uses.
 */
export const MEDICINE_TYPE_SUGGESTIONS = [
  "TABLET",
  "CAPSULE",
  "SYRUP",
  "SUSPENSION",
  "INJECTION",
  "DROPS",
  "CREAM",
  "OINTMENT",
  "POWDER",
  "SPRAY",
  "GEL",
  "OTHER",
] as const;

export const MEDICINE_ROUTE_SUGGESTIONS = [
  "ORAL",
  "INTRAVENOUS",
  "INTRAMUSCULAR",
  "SUBCUTANEOUS",
  "TOPICAL",
  "SUBLINGUAL",
  "RECTAL",
  "INHALATION",
  "NASAL",
  "OPHTHALMIC",
  "OTIC",
  "TRANSDERMAL",
] as const;

export const medicineConsumableFormSchema = z.object({
  stockItemId: z.string().trim().min(1, "Select a consumable stock item"),
  quantityPerAdministration: z
    .string()
    .trim()
    .min(1, "Quantity per administration is required")
    .max(30, "Quantity per administration is too long")
    .refine((value) => {
      const parsed = Number(value);
      return (
        /^\d+(\.\d+)?$/.test(value) &&
        Number.isFinite(parsed) &&
        parsed >= 0.001
      );
    }, "Enter a quantity of 0.001 or more"),
});

export type MedicineConsumableFormValues = z.infer<
  typeof medicineConsumableFormSchema
>;

export const medicineFormSchema = z
  .object({
    medicineName: z
      .string()
      .trim()
      .min(1, "Medicine name is required")
      .max(150, "Medicine name cannot exceed 150 characters"),
    medicineType: z
      .string()
      .trim()
      .min(1, "Medicine type is required")
      .max(50, "Medicine type cannot exceed 50 characters"),
    route: z
      .string()
      .trim()
      .min(1, "Medicine route is required")
      .max(50, "Medicine route cannot exceed 50 characters"),
    isAvailableInClinic: z.boolean(),
    stockItemId: z.string().trim().optional().or(z.literal("")),
    consumables: z
      .array(medicineConsumableFormSchema)
      .max(50, "A medicine cannot have more than 50 consumables"),
  })
  .superRefine((values, context) => {
    if (values.isAvailableInClinic && !values.stockItemId) {
      context.addIssue({
        code: "custom",
        path: ["stockItemId"],
        message:
          "Select an active medicine stock item when the medicine is available in clinic",
      });
    }

    const seenStockItemIds = new Set<string>();

    values.consumables.forEach((consumable, index) => {
      if (!consumable.stockItemId) return;

      if (seenStockItemIds.has(consumable.stockItemId)) {
        context.addIssue({
          code: "custom",
          path: ["consumables", index, "stockItemId"],
          message: "Each consumable stock item can only be selected once",
        });
      }

      seenStockItemIds.add(consumable.stockItemId);
    });
  });

export type MedicineFormValues = z.infer<typeof medicineFormSchema>;
