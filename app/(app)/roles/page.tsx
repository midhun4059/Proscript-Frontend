import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { RolesView } from "@/features/roles/components/roles-view";

export const metadata: Metadata = {
  title: "Roles & permissions",
};

export const instant = false;

export default function RolesPage() {
  return (
    <ModuleGuard moduleKey="role_management">
      <RolesView />
    </ModuleGuard>
  );
}
