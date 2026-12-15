import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { PatientsView } from "@/features/patients/components/patients-view";

export const metadata: Metadata = {
  title: "Patients",
};

export const instant = false;

export default function PatientsPage() {
  return (
    <ModuleGuard moduleKey="patient_management">
      <PatientsView />
    </ModuleGuard>
  );
}
