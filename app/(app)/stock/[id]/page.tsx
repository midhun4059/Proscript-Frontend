import type { Metadata } from "next";

import { StockItemDetailView } from "@/features/stock/components/stock-item-detail-view";

export const metadata: Metadata = {
  title: "Stock item details",
};

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function StockItemDetailPage({ params }: Props) {
  const { id } = await params;

  return <StockItemDetailView stockItemId={id} />;
}
