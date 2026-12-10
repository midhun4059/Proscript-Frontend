import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { UserDetailView } from "@/features/users/components/user-detail-view";

export const metadata: Metadata = {
  title: "User details",
};

export const instant = false;

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <ModuleGuard moduleKey="user_management">
      <UserDetailView userId={id} />
    </ModuleGuard>
  );
}
