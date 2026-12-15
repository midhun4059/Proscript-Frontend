import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { DoctorEditView } from "@/features/doctors/components/doctor-edit-view";

export const metadata: Metadata = {
  title: "Edit doctor",
};

export const instant = false;

export default async function EditDoctorPage({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;

  return (
    <ModuleGuard moduleKey="doctor_management">
      <DoctorEditView doctorId={publicId} />
    </ModuleGuard>
  );
}
