"use client";

import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";

const MODULE_KEY = "package_management";

export function usePackagePermissions() {
  const canViewTable = useHasComponentPermission(
    MODULE_KEY,
    "package_table",
  );
  const canViewCards = useHasComponentPermission(
    MODULE_KEY,
    "package_cards",
  );
  const canCreate = useHasComponentPermission(MODULE_KEY, "package_add");
  const canManageStatus = useHasComponentPermission(
    MODULE_KEY,
    "package_status",
  );
  const canManageActions = useHasComponentPermission(
    MODULE_KEY,
    "package_actions",
  );

  return {
    canViewTable,
    canViewCards,
    canViewList: canViewTable || canViewCards,
    canCreate,
    canManageStatus,
    canManageActions,
  };
}
