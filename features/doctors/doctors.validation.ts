import { z } from "zod";

import { WEEK_DAYS } from "./doctors.constants";

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function positiveFeeString(message: string) {
  return z
    .string()
    .trim()
    .min(1, "This field is required")
    .refine((value) => {
      const parsed = Number(value);
      return Number.isFinite(parsed) && parsed > 0;
    }, message);
}

export const weeklyAvailabilityFormSchema = z
  .object({
    day: z.enum(WEEK_DAYS, { message: "Select a valid weekday" }),
    startTime: z
      .string()
      .regex(TIME_PATTERN, "Select a valid start time"),
    endTime: z.string().regex(TIME_PATTERN, "Select a valid end time"),
  })
  .refine((entry) => entry.endTime > entry.startTime, {
    path: ["endTime"],
    message: "End time must be after start time",
  });

export const doctorFormSchema = z
  .object({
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
    normalFee: positiveFeeString(
      "Normal consultation fee must be greater than 0",
    ),
    isSpecialFeeEnabled: z.boolean(),
    specialFee: z.string().trim().optional().or(z.literal("")),
    weeklyAvailability: z.array(weeklyAvailabilityFormSchema),
  })
  .superRefine((values, context) => {
    if (!values.isSpecialFeeEnabled) {
      return;
    }

    const specialFee = values.specialFee?.trim() ?? "";

    if (!specialFee) {
      context.addIssue({
        code: "custom",
        path: ["specialFee"],
        message: "Special consultation fee is required when enabled",
      });
      return;
    }

    const parsed = Number(specialFee);

    if (!Number.isFinite(parsed) || parsed <= 0) {
      context.addIssue({
        code: "custom",
        path: ["specialFee"],
        message: "Special consultation fee must be greater than 0",
      });
    }
  });

export type DoctorFormValues = z.infer<typeof doctorFormSchema>;
