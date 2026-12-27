"use client";

import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";

const MODULE_KEY = "billing_and_checkout";

export function useBillingPermissions() {
  const canViewCards = useHasComponentPermission(MODULE_KEY, "billing_cards");
  const canViewTable = useHasComponentPermission(MODULE_KEY, "billing_table");
  const canCreate = useHasComponentPermission(MODULE_KEY, "billing_create");
  const canManage = useHasComponentPermission(MODULE_KEY, "billing_actions");

  return {
    canViewCards,
    canViewTable,
    canViewList: canViewCards || canViewTable,
    canViewDetail: canViewTable,
    canCreate,
    canManage,
    canCheckout: canManage,
    canVoid: canManage,
  };
}
