import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { PatientCreateView } from "@/features/patients/components/patient-create-view";

export const metadata: Metadata = {
  title: "Add patient",
};

export const instant = false;

export default function NewPatientPage() {
  return (
    <ModuleGuard moduleKey="patient_management">
      <PatientCreateView />
    </ModuleGuard>
  );
}
