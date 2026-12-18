"use client";

import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";

const MODULE_KEY = "medicine_management";

export function useMedicinePermissions() {
  const canViewCards = useHasComponentPermission(
    MODULE_KEY,
    "medicine_cards",
  );
  const canViewTable = useHasComponentPermission(
    MODULE_KEY,
    "medicine_table",
  );
  const canCreate = useHasComponentPermission(MODULE_KEY, "medicine_add");
  const canManageStatus = useHasComponentPermission(
    MODULE_KEY,
    "medicine_status",
  );
  const canManageActions = useHasComponentPermission(
    MODULE_KEY,
    "medicine_actions",
  );

  return {
    canViewCards,
    canViewTable,
    canViewList: canViewCards || canViewTable,
    canCreate,
    canManageStatus,
    canManageActions,
  };
}
