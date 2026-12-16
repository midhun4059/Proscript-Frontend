import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { AppointmentEditView } from "@/features/appointments/components/appointment-edit-view";

export const metadata: Metadata = {
  title: "Edit appointment",
};

export const instant = false;

type EditAppointmentPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditAppointmentPage({ params }: EditAppointmentPageProps) {
  const { id } = await params;

  return (
    <ModuleGuard moduleKey="appointment_management">
      <AppointmentEditView appointmentId={id} />
    </ModuleGuard>
  );
}
