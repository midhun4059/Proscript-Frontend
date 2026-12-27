import type { PermissionMenu } from "@/features/permissions/permissions.types";

/**
 * Real feature screens will be registered here as they are built. Until then
 * every permitted module opens the safe module shell at /modules/:key.
 */
const MODULE_ROUTE_OVERRIDES: Record<string, string> = {
  user_management: "/users",
  menu_management: "/menus",
  role_management: "/roles",
  patient_management: "/patients",
  doctor_management: "/doctors",
  appointment_management: "/appointments",
  stock_management: "/stock",
  medicine_management: "/medicine",
  package_management: "/package",
  prescription_management: "/prescription",
  billing_and_checkout: "/billing",
};

export function getModuleHref(
  module: Pick<PermissionMenu, "moduleKey">,
): string {
  return (
    MODULE_ROUTE_OVERRIDES[module.moduleKey] ??
    `/modules/${encodeURIComponent(module.moduleKey)}`
  );
}
