import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { UsersView } from "@/features/users/components/users-view";

export const metadata: Metadata = {
  title: "Users",
};

/**
 * Feature data is loaded with the in-memory access token, so this segment
 * intentionally blocks during navigation.
 */
export const instant = false;

export default function UsersPage() {
  return (
    <ModuleGuard moduleKey="user_management">
      <UsersView />
    </ModuleGuard>
  );
}
