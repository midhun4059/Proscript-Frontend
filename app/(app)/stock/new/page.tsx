import type { Metadata } from "next";

import { StockItemCreateView } from "@/features/stock/components/stock-item-create-view";

export const metadata: Metadata = {
  title: "Add stock item",
};

export const instant = false;

export default function NewStockItemPage() {
  return <StockItemCreateView />;
}
