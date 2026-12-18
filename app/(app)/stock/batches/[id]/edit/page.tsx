import type { Metadata } from "next";

import { StockBatchEditView } from "@/features/stock/components/stock-batch-edit-view";

export const metadata: Metadata = {
  title: "Edit stock batch",
};

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditStockBatchPage({ params }: Props) {
  const { id } = await params;

  return <StockBatchEditView stockBatchId={id} />;
}
