import { z } from "zod";

const keyPattern = /^[a-zA-Z0-9_-]+$/;

const orderMessage = "Use a whole number of 1 or more";

const orderSchema = z
  .string()
  .trim()
  .min(1, "Order is required")
  .regex(/^\d+$/, orderMessage)
  .refine((value) => Number(value) >= 1, orderMessage);

const componentSchema = z.object({
  _id: z.string().optional(),
  componentName: z.string().trim().min(1, "Component name is required"),
  componentKey: z
    .string()
    .trim()
    .min(1, "Component key is required")
    .regex(keyPattern, "Use letters, numbers, _ or - only"),
  componentOrder: orderSchema,
});

export function createMenuFormSchema() {
  return z
    .object({
      moduleName: z.string().trim().min(1, "Menu name is required"),
      moduleKey: z
        .string()
        .trim()
        .min(1, "Menu key is required")
        .regex(keyPattern, "Use letters, numbers, _ or - only"),
      moduleUrl: z.string(),
      moduleIcon: z.string(),
      menuType: z.enum(["primary", "secondary"]),
      parentModuleId: z.string(),
      moduleOrder: orderSchema,
      components: z.array(componentSchema),
    })
    .superRefine((values, ctx) => {
      if (values.menuType === "secondary" && !values.parentModuleId) {
        ctx.addIssue({
          code: "custom",
          path: ["parentModuleId"],
          message: "Select a parent menu for this sub menu",
        });
      }

      if (values.components.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["components"],
          message: "Add at least one component to the menu",
        });
      }

      const keys = values.components.map((component) =>
        component.componentKey.trim().toLowerCase(),
      );
      const duplicateKeyIndex = keys.findIndex(
        (key, index) => key.length > 0 && keys.indexOf(key) !== index,
      );

      if (duplicateKeyIndex !== -1) {
        ctx.addIssue({
          code: "custom",
          path: ["components", duplicateKeyIndex, "componentKey"],
          message: "Component keys must be unique within a menu",
        });
      }

      const orders = values.components.map((component) =>
        Number(component.componentOrder),
      );
      const duplicateOrderIndex = orders.findIndex(
        (order, index) =>
          Number.isFinite(order) &&
          order > 0 &&
          orders.indexOf(order) !== index,
      );

      if (duplicateOrderIndex !== -1) {
        ctx.addIssue({
          code: "custom",
          path: ["components", duplicateOrderIndex, "componentOrder"],
          message: "Component orders must be unique within a menu",
        });
      }
    });
}

export type MenuFormComponentValues = {
  _id?: string;
  componentName: string;
  componentKey: string;
  componentOrder: string;
};

export type MenuFormValues = {
  moduleName: string;
  moduleKey: string;
  moduleUrl: string;
  moduleIcon: string;
  menuType: "primary" | "secondary";
  parentModuleId: string;
  moduleOrder: string;
  components: MenuFormComponentValues[];
};
