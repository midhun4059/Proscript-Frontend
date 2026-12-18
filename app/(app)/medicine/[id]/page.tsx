import type { Metadata } from "next";

import { MedicineModuleGuard } from "@/features/medicines/components/medicine-module-guard";
import { MedicineDetailView } from "@/features/medicines/components/medicine-detail-view";

export const metadata: Metadata = {
  title: "Medicine details",
};

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function MedicineDetailPage({ params }: Props) {
  const { id } = await params;

  return (
    <MedicineModuleGuard>
      <MedicineDetailView medicineId={id} />
    </MedicineModuleGuard>
  );
}
