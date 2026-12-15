import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { DoctorCreateView } from "@/features/doctors/components/doctor-create-view";

export const metadata: Metadata = {
  title: "Add doctor",
};

export const instant = false;

export default function NewDoctorPage() {
  return (
    <ModuleGuard moduleKey="doctor_management">
      <DoctorCreateView />
    </ModuleGuard>
  );
}
