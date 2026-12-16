import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { AppointmentsView } from "@/features/appointments/components/appointments-view";

export const metadata: Metadata = {
  title: "Appointments",
};

export const instant = false;

export default function AppointmentsPage() {
  return (
    <ModuleGuard moduleKey="appointment_management">
      <AppointmentsView />
    </ModuleGuard>
  );
}
