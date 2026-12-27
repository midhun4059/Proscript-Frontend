import type { Metadata } from "next";

import { ModuleGuard } from "@/components/auth/module-guard";
import { BillDetailView } from "@/features/billing/components/bill-detail-view";

export const metadata: Metadata = {
  title: "Billing receipt",
};

export const instant = false;

type BillDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function BillDetailPage({ params }: BillDetailPageProps) {
  const { id } = await params;

  return (
    <ModuleGuard moduleKey="billing_and_checkout">
      <BillDetailView billId={id} />
    </ModuleGuard>
  );
}
