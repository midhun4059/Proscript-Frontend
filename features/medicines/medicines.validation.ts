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
  });

export type MedicineFormValues = z.infer<typeof medicineFormSchema>;
