import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { PatientDetailView } from "@/features/patients/components/patient-detail-view";

export const metadata: Metadata = {
  title: "Patient details",
};

export const instant = false;

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <ModuleGuard moduleKey="patient_management">
      <PatientDetailView patientId={id} />
    </ModuleGuard>
  );
}
