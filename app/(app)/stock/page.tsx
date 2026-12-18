import type { Metadata } from "next";

import { StockItemsView } from "@/features/stock/components/stock-items-view";

export const metadata: Metadata = {
  title: "Stock",
};

export const instant = false;

export default function StockPage() {
  return <StockItemsView />;
}
