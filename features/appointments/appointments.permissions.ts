"use client";

import { useHasComponentPermission } from "@/features/permissions/permissions.hooks";

const MODULE_KEY = "appointment_management";

/**
 * The menu has carried both naming styles for these controls. Accepting both
 * keeps existing role data working while the canonical keys remain
 * appointment_add / appointment_edit / appointment_status.
 */
export function useAppointmentPermissions() {
  const canViewTable = useHasComponentPermission(
    MODULE_KEY,
    "appointment_table",
  );
  const hasAppointmentAdd = useHasComponentPermission(
    MODULE_KEY,
    "appointment_add",
  );
  const hasScheduleAppointment = useHasComponentPermission(
    MODULE_KEY,
    "schedule_appointment",
  );
  const hasAppointmentEdit = useHasComponentPermission(
    MODULE_KEY,
    "appointment_edit",
  );
  const hasEditAppointment = useHasComponentPermission(
    MODULE_KEY,
    "edit_appointment",
  );
  const hasAppointmentDelete = useHasComponentPermission(
    MODULE_KEY,
    "appointment_delete",
  );

  const canCreate = hasAppointmentAdd || hasScheduleAppointment;
  const canEdit = hasAppointmentEdit || hasEditAppointment;
  const canManageStatus = useHasComponentPermission(
    MODULE_KEY,
    "appointment_status",
  );

  // Delete has no separate permission in the existing menu data, so it follows
  // the appointment-edit capability. A dedicated key is honored when present.
  const canDelete = hasAppointmentDelete || canEdit;

  return {
    canViewTable,
    canCreate,
    canEdit,
    canManageStatus,
    canDelete,
    showActions: canEdit || canDelete,
  };
}
