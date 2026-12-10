import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { UserCreateView } from "@/features/users/components/user-create-view";

export const metadata: Metadata = {
  title: "Add user",
};

export const instant = false;

export default function NewUserPage() {
  return (
    <ModuleGuard moduleKey="user_management">
      <UserCreateView />
    </ModuleGuard>
  );
}
