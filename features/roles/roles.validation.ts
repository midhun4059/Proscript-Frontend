import { z } from "zod";

const MONGO_ID_PATTERN = /^[0-9a-f]{24}$/i;

export function createRoleFormSchema() {
  return z.object({
    roleName: z
      .string()
      .trim()
      .min(2, "Role name must be at least 2 characters")
      .max(50, "Role name cannot exceed 50 characters"),
    description: z
      .string()
      .trim()
      .max(250, "Description cannot exceed 250 characters"),
    defaultPageModuleId: z
      .string()
      .trim()
      .refine(
        (value) => value.length === 0 || MONGO_ID_PATTERN.test(value),
        "Select a valid default page",
      ),
  });
}

export type RoleFormValues = {
  roleName: string;
  description: string;
  defaultPageModuleId: string;
};
