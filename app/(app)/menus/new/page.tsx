import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { MenuCreateView } from "@/features/menus/components/menu-create-view";

export const metadata: Metadata = {
  title: "Add menu",
};

export const instant = false;

export default function NewMenuPage() {
  return (
    <ModuleGuard moduleKey="menu_management">
      <MenuCreateView />
    </ModuleGuard>
  );
}
