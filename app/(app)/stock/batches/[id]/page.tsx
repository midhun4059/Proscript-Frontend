import type { Metadata } from "next";

import { StockBatchDetailView } from "@/features/stock/components/stock-batch-detail-view";

export const metadata: Metadata = {
  title: "Stock batch details",
};

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function StockBatchDetailPage({ params }: Props) {
  const { id } = await params;

  return <StockBatchDetailView stockBatchId={id} />;
}
