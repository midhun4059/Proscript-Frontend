import { z } from "zod";

export function createUserFormSchema(requirePassword: boolean) {
  return z
    .object({
      fullName: z.string().trim().min(1, "Full name is required"),
      email: z
        .string()
        .trim()
        .min(1, "Email is required")
        .email("Enter a valid email address"),
      password: z.string(),
      confirmPassword: z.string(),
      roleId: z.string().min(1, "Select a role"),
    })
    .superRefine((values, ctx) => {
      if (!requirePassword) {
        return;
      }

      if (values.password.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["password"],
          message: "Password is required",
        });
      } else if (values.password.length < 8) {
        ctx.addIssue({
          code: "custom",
          path: ["password"],
          message: "Password must be at least 8 characters",
        });
      }

      if (values.confirmPassword.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["confirmPassword"],
          message: "Please re-enter the password",
        });
        return;
      }

      if (values.password !== values.confirmPassword) {
        ctx.addIssue({
          code: "custom",
          path: ["confirmPassword"],
          message: "Passwords do not match",
        });
      }
    });
}

export type UserFormValues = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  roleId: string;
};

export const currentPasswordFormSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
});

export type CurrentPasswordFormValues = z.infer<
  typeof currentPasswordFormSchema
>;

export function newPasswordFormSchema(currentPassword: string) {
  return z
    .object({
      newPassword: z.string(),
      confirmPassword: z.string(),
    })
    .superRefine((values, ctx) => {
      if (values.newPassword.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["newPassword"],
          message: "New password is required",
        });
      } else if (values.newPassword.length < 8) {
        ctx.addIssue({
          code: "custom",
          path: ["newPassword"],
          message: "New password must be at least 8 characters",
        });
      } else if (values.newPassword === currentPassword) {
        ctx.addIssue({
          code: "custom",
          path: ["newPassword"],
          message: "New password must be different from the current password",
        });
      }

      if (values.confirmPassword.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["confirmPassword"],
          message: "Please confirm the new password",
        });
        return;
      }

      if (values.newPassword !== values.confirmPassword) {
        ctx.addIssue({
          code: "custom",
          path: ["confirmPassword"],
          message: "Passwords do not match",
        });
      }
    });
}

export type NewPasswordFormValues = z.infer<
  ReturnType<typeof newPasswordFormSchema>
>;
