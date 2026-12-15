import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { DoctorDetailView } from "@/features/doctors/components/doctor-detail-view";

export const metadata: Metadata = {
  title: "Doctor details",
};

export const instant = false;

export default async function DoctorDetailPage({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;

  return (
    <ModuleGuard moduleKey="doctor_management">
      <DoctorDetailView doctorId={publicId} />
    </ModuleGuard>
  );
}
