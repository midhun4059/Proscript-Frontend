import type { Metadata } from "next";

import { MedicineModuleGuard } from "@/features/medicines/components/medicine-module-guard";
import { MedicinesView } from "@/features/medicines/components/medicines-view";

export const metadata: Metadata = {
  title: "Medicines",
};

export const instant = false;

export default function MedicinesPage() {
  return (
    <MedicineModuleGuard>
      <MedicinesView />
    </MedicineModuleGuard>
  );
}
