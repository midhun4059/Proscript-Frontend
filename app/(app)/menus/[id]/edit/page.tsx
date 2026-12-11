import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { MenuEditView } from "@/features/menus/components/menu-edit-view";

export const metadata: Metadata = {
  title: "Edit menu",
};

export const instant = false;

export default async function EditMenuPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <ModuleGuard moduleKey="menu_management">
      <MenuEditView menuId={id} />
    </ModuleGuard>
  );
}
