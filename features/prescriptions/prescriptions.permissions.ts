"use client";

import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";

const MODULE_KEY = "prescription_management";

export function usePrescriptionPermissions() {
  const canCreate = useHasComponentPermission(
    MODULE_KEY,
    "prescription_actions",
  );
  const canViewCards = useHasComponentPermission(
    MODULE_KEY,
    "prescription_cards",
  );
  const canViewTable = useHasComponentPermission(
    MODULE_KEY,
    "prescription_table",
  );
  const canViewDetail = useHasComponentPermission(
    MODULE_KEY,
    "prescription_view",
  );
  const canEdit = useHasComponentPermission(
    MODULE_KEY,
    "prescription_edit",
  );

  return {
    canCreate,
    canViewCards,
    canViewTable,
    canViewList: canViewCards || canViewTable,
    canViewDetail,
    canEdit,
    // The backend uses prescription_edit for both PATCH and DELETE.
    canDelete: canEdit,
  };
}
