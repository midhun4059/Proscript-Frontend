import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { PatientEditView } from "@/features/patients/components/patient-edit-view";

export const metadata: Metadata = {
  title: "Edit patient",
};

export const instant = false;

export default async function EditPatientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <ModuleGuard moduleKey="patient_management">
      <PatientEditView patientId={id} />
    </ModuleGuard>
  );
}
