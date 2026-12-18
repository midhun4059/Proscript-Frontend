import type { Metadata } from "next";

import { MedicineModuleGuard } from "@/features/medicines/components/medicine-module-guard";
import { MedicineEditView } from "@/features/medicines/components/medicine-edit-view";

export const metadata: Metadata = {
  title: "Edit medicine",
};

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditMedicinePage({ params }: Props) {
  const { id } = await params;

  return (
    <MedicineModuleGuard>
      <MedicineEditView medicineId={id} />
    </MedicineModuleGuard>
  );
}
