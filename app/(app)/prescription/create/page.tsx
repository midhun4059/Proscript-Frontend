import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { PrescriptionCreateView } from "@/features/prescriptions/components/prescription-create-view";

export const metadata: Metadata = {
  title: "Create prescription",
};

export const instant = false;

type CreatePrescriptionPageProps = {
  searchParams: Promise<{ appointmentId?: string | string[] }>;
};

export default async function CreatePrescriptionPage({
  searchParams,
}: CreatePrescriptionPageProps) {
  const query = await searchParams;
  const appointmentId =
    typeof query.appointmentId === "string" ? query.appointmentId : undefined;

  return (
    <ModuleGuard moduleKey="prescription_management">
      <PrescriptionCreateView appointmentId={appointmentId} />
    </ModuleGuard>
  );
}
