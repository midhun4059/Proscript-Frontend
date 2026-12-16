import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { AppointmentDetailView } from "@/features/appointments/components/appointment-detail-view";

export const metadata: Metadata = {
  title: "Appointment details",
};

export const instant = false;

type AppointmentDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AppointmentDetailPage({
  params,
}: AppointmentDetailPageProps) {
  const { id } = await params;

  return (
    <ModuleGuard moduleKey="appointment_management">
      <AppointmentDetailView appointmentId={id} />
    </ModuleGuard>
  );
}
