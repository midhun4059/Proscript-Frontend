import { z } from "zod";

export const APPOINTMENT_STATUS_OPTIONS = [
  "Scheduled",
  "Arrived",
  "In Consultation",
  "Completed",
  "Cancelled",
  "No Show",
  "Rescheduled",
] as const;

export const APPOINTMENT_TYPE_OPTIONS = [
  "New Appointment",
  "Follow-Up",
] as const;

export const APPOINTMENT_SEVERITY_OPTIONS = [
  { value: "mild", label: "Mild", rating: 2 },
  { value: "moderate", label: "Moderate", rating: 5 },
  { value: "severe", label: "Severe", rating: 9 },
] as const;

export const appointmentFormSchema = z.object({
  patientId: z.string().trim().min(1, "Patient is required"),
  doctorId: z.string().trim().min(1, "Doctor is required"),
  appointmentDate: z.string().trim().min(1, "Appointment date is required"),
  appointmentTime: z
    .string()
    .trim()
    .min(1, "Appointment time is required")
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Time must be in HH:mm format"),
  appointmentType: z.enum(APPOINTMENT_TYPE_OPTIONS),
  disease: z
    .string()
    .trim()
    .max(250, "Reason cannot exceed 250 characters")
    .optional()
    .or(z.literal("")),
  severity: z.enum(["", "mild", "moderate", "severe"]).optional(),
  appointmentStatus: z.enum(APPOINTMENT_STATUS_OPTIONS),
});

export type AppointmentFormValues = z.infer<typeof appointmentFormSchema>;
