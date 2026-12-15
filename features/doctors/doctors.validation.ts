import { z } from "zod";

export const doctorFormSchema = z.object({
  userId: z.string().trim().min(1, "Select a user"),
  registrationNumber: z
    .string()
    .trim()
    .min(1, "Registration number is required")
    .max(50, "Registration number cannot exceed 50 characters"),
  qualification: z
    .string()
    .trim()
    .min(1, "Qualification is required")
    .max(150, "Qualification cannot exceed 150 characters"),
  specialization: z
    .string()
    .trim()
    .min(1, "Specialization is required")
    .max(100, "Specialization cannot exceed 100 characters"),
  phoneNumber: z.string().optional().or(z.literal("")),
  signatureUrl: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine((value) => {
      if (!value) return true;
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    }, "Enter a valid signature URL"),
});

export type DoctorFormValues = z.infer<typeof doctorFormSchema>;
