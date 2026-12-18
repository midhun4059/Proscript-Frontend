import type { Metadata } from "next";

import { StockBatchesView } from "@/features/stock/components/stock-batches-view";

export const metadata: Metadata = {
  title: "Stock batches",
};

export const instant = false;

export default function StockBatchesPage() {
  return <StockBatchesView />;
}
