import { z } from "zod";

export const RELATIONSHIP_OPTIONS = [
  "Mother",
  "Father",
  "Son",
  "Daughter",
  "Spouse",
  "Sibling",
  "Guardian",
  "Relative",
  "Other",
] as const;

export const patientContactFormSchema = z
  .object({
    relatedPatientId: z.string().optional().or(z.literal("")),
    contactName: z.string().trim().optional().or(z.literal("")),
    relationshipToPatient: z.enum(RELATIONSHIP_OPTIONS),
    phoneNumber: z.string().optional().or(z.literal("")),
    isPrimary: z.boolean(),
    canReceiveReminders: z.boolean(),
    consentForReminders: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (!value.relatedPatientId && !value.contactName?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["contactName"],
        message: "Select a patient or enter a contact name",
      });
    }

    if (value.canReceiveReminders && !value.consentForReminders) {
      ctx.addIssue({
        code: "custom",
        path: ["consentForReminders"],
        message: "Consent is required before enabling reminders",
      });
    }
  });

export const patientFormSchema = z
  .object({
    fullName: z.string().trim().min(1, "Patient name is required").max(100, "Name is too long"),
    dateOfBirth: z.string().optional().or(z.literal("")),
    age: z
      .string()
      .optional()
      .or(z.literal(""))
      .refine((value) => {
        if (!value) return true;
        const n = Number(value);
        return Number.isInteger(n) && n >= 0 && n <= 150;
      }, "Age must be between 0 and 150"),
    gender: z.enum(["Male", "Female", "Other"], {
      message: "Select a gender",
    }),
    phoneNumber: z.string().optional().or(z.literal("")),
    address: z.string().max(500, "Address is too long").optional().or(z.literal("")),
    diagnosis: z.string().optional().or(z.literal("")),
    contacts: z.array(patientContactFormSchema),
  })
  .superRefine((values, ctx) => {
    const primaryCount = values.contacts.filter((contact) => contact.isPrimary).length;
    if (primaryCount > 1) {
      values.contacts.forEach((contact, index) => {
        if (contact.isPrimary) {
          ctx.addIssue({
            code: "custom",
            path: ["contacts", index, "isPrimary"],
            message: "Only one primary contact is allowed",
          });
        }
      });
    }
  });

export type PatientContactFormValues = z.infer<typeof patientContactFormSchema>;
export type PatientFormValues = z.infer<typeof patientFormSchema>;
