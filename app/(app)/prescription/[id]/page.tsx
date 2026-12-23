import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { PrescriptionView } from "@/features/prescriptions/components/prescription-view";

export const metadata: Metadata = {
  title: "Prescription details",
};

export const instant = false;

type PrescriptionDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function PrescriptionDetailPage({
  params,
}: PrescriptionDetailPageProps) {
  const { id } = await params;

  return (
    <ModuleGuard moduleKey="prescription_management">
      <PrescriptionView prescriptionId={id} />
    </ModuleGuard>
  );
}
