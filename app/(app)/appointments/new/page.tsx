import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { AppointmentCreateView } from "@/features/appointments/components/appointment-create-view";

export const metadata: Metadata = {
  title: "Add appointment",
};

export const instant = false;

export default function NewAppointmentPage() {
  return (
    <ModuleGuard moduleKey="appointment_management">
      <AppointmentCreateView />
    </ModuleGuard>
  );
}
