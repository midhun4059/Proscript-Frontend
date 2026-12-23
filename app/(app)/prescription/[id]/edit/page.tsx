import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { PrescriptionEditView } from "@/features/prescriptions/components/prescription-edit-view";

export const metadata: Metadata = {
  title: "Edit prescription",
};

export const instant = false;

type EditPrescriptionPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditPrescriptionPage({
  params,
}: EditPrescriptionPageProps) {
  const { id } = await params;

  return (
    <ModuleGuard moduleKey="prescription_management">
      <PrescriptionEditView prescriptionId={id} />
    </ModuleGuard>
  );
}
