import type { ReactNode } from "react";

import { ModuleGuard } from "@/components/auth/module-guard";

export function MedicineModuleGuard({ children }: { children: ReactNode }) {
  return <ModuleGuard moduleKey="medicine_management">{children}</ModuleGuard>;
}
