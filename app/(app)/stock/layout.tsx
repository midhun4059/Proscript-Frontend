import type { ReactNode } from "react";

import { StockModuleGuard } from "@/features/stock/components/stock-module-guard";
import { StockTabs } from "@/features/stock/components/stock-tabs";

export default function StockLayout({ children }: { children: ReactNode }) {
  return (
    <StockModuleGuard>
      <div className="space-y-6">
        <StockTabs />
        {children}
      </div>
    </StockModuleGuard>
  );
}
