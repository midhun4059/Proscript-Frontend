import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { MenusView } from "@/features/menus/components/menus-view";

export const metadata: Metadata = {
  title: "Menu management",
};

export const instant = false;

export default function MenusPage() {
  return (
    <ModuleGuard moduleKey="menu_management">
      <MenusView />
    </ModuleGuard>
  );
}
