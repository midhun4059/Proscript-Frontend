import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { PrescriptionsView } from "@/features/prescriptions/components/prescriptions-view";

export const metadata: Metadata = {
  title: "Prescriptions",
};

export const instant = false;

export default function PrescriptionsPage() {
  return (
    <ModuleGuard moduleKey="prescription_management">
      <PrescriptionsView />
    </ModuleGuard>
  );
}
