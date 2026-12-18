import { z } from "zod";

export const packageFormSchema = z.object({
  packageName: z
    .string()
    .trim()
    .min(1, "Package name is required")
    .max(150, "Package name cannot exceed 150 characters"),
  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters"),
  medicineIds: z
    .array(z.string().min(1))
    .min(1, "Select at least one medicine"),
});

export type PackageFormValues = z.infer<typeof packageFormSchema>;
