import type { Metadata } from "next";

import { MedicineModuleGuard } from "@/features/medicines/components/medicine-module-guard";
import { MedicineCreateView } from "@/features/medicines/components/medicine-create-view";

export const metadata: Metadata = {
  title: "Add medicine",
};

export const instant = false;

export default function NewMedicinePage() {
  return (
    <MedicineModuleGuard>
      <MedicineCreateView />
    </MedicineModuleGuard>
  );
}
