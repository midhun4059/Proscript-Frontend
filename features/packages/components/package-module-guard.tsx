import type { ReactNode } from "react";

import { ModuleGuard } from "@/components/auth/module-guard";

export function PackageModuleGuard({ children }: { children: ReactNode }) {
  return <ModuleGuard moduleKey="package_management">{children}</ModuleGuard>;
}
