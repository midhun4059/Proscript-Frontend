import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { RoleDetailView } from "@/features/roles/components/role-detail-view";

export const metadata: Metadata = {
  title: "Role permissions",
};

export const instant = false;

export default async function RoleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <ModuleGuard moduleKey="role_management">
      <RoleDetailView roleId={id} />
    </ModuleGuard>
  );
}
