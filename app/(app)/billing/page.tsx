import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { BillsView } from "@/features/billing/components/bills-view";

export const metadata: Metadata = {
  title: "Billing",
};

export const instant = false;

export default function BillingPage() {
  return (
    <ModuleGuard moduleKey="billing_and_checkout">
      <BillsView />
    </ModuleGuard>
  );
}
