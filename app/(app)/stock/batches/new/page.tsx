import type { Metadata } from "next";

import { StockBatchCreateView } from "@/features/stock/components/stock-batch-create-view";

export const metadata: Metadata = {
  title: "Add stock batch",
};

export const instant = false;

type Props = {
  searchParams: Promise<{ stockItemId?: string | string[] }>;
};

export default async function NewStockBatchPage({ searchParams }: Props) {
  const query = await searchParams;
  const stockItemId =
    typeof query.stockItemId === "string" ? query.stockItemId : undefined;

  return <StockBatchCreateView initialStockItemId={stockItemId} />;
}
