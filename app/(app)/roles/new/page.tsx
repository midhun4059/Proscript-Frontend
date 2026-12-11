import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { RoleCreateView } from "@/features/roles/components/role-create-view";

export const metadata: Metadata = {
  title: "Add role",
};

export const instant = false;

export default function NewRolePage() {
  return (
    <ModuleGuard moduleKey="role_management">
      <RoleCreateView />
    </ModuleGuard>
  );
}
