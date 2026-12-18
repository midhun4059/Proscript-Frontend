"use client";

import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";

const MODULE_KEY = "stock_management";

export function useStockPermissions() {
  const canViewCards = useHasComponentPermission(
    MODULE_KEY,
    "stock_item_cards",
  );
  const canViewItems = useHasComponentPermission(
    MODULE_KEY,
    "stock_item_table",
  );
  const canViewItem = useHasComponentPermission(
    MODULE_KEY,
    "stock_item_view",
  );
  const canCreateItem = useHasComponentPermission(
    MODULE_KEY,
    "stock_item_add",
  );
  const canEditItem = useHasComponentPermission(
    MODULE_KEY,
    "stock_item_edit",
  );
  const canManageItemStatus = useHasComponentPermission(
    MODULE_KEY,
    "stock_item_status",
  );
  const canViewBatches = useHasComponentPermission(
    MODULE_KEY,
    "stock_batch_table",
  );
  const canCreateBatch = useHasComponentPermission(
    MODULE_KEY,
    "stock_batch_add",
  );
  const canEditBatch = useHasComponentPermission(
    MODULE_KEY,
    "stock_batch_edit",
  );

  return {
    canViewCards,
    canViewItems,
    canViewItem,
    canCreateItem,
    canEditItem,
    canManageItemStatus,
    canViewBatches,
    canCreateBatch,
    canEditBatch,
  };
}
