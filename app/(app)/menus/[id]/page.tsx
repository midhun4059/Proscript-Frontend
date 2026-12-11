import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { MenuDetailView } from "@/features/menus/components/menu-detail-view";

export const metadata: Metadata = {
  title: "Menu details",
};

export const instant = false;

export default async function MenuDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <ModuleGuard moduleKey="menu_management">
      <MenuDetailView menuId={id} />
    </ModuleGuard>
  );
}
