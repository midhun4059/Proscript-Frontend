import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { DoctorsView } from "@/features/doctors/components/doctors-view";

export const metadata: Metadata = {
  title: "Doctors",
};

export const instant = false;

export default function DoctorsPage() {
  return (
    <ModuleGuard moduleKey="doctor_management">
      <DoctorsView />
    </ModuleGuard>
  );
}
