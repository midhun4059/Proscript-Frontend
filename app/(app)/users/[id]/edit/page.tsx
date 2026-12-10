import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { UserEditView } from "@/features/users/components/user-edit-view";

export const metadata: Metadata = {
  title: "Edit user",
};

export const instant = false;

export default async function EditUserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <ModuleGuard moduleKey="user_management">
      <UserEditView userId={id} />
    </ModuleGuard>
  );
}
