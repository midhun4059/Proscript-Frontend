import type { ReactNode } from "react";

import { ModuleGuard } from "@/components/auth/module-guard";

export function StockModuleGuard({ children }: { children: ReactNode }) {
  return <ModuleGuard moduleKey="stock_management">{children}</ModuleGuard>;
}
