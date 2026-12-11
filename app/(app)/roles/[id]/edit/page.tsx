import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { RoleEditView } from "@/features/roles/components/role-edit-view";

export const metadata: Metadata = {
  title: "Edit role",
};

export const instant = false;

export default async function EditRolePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <ModuleGuard moduleKey="role_management">
      <RoleEditView roleId={id} />
    </ModuleGuard>
  );
}
