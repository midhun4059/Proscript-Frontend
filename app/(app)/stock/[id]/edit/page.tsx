import type { Metadata } from "next";

import { StockItemEditView } from "@/features/stock/components/stock-item-edit-view";

export const metadata: Metadata = {
  title: "Edit stock item",
};

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditStockItemPage({ params }: Props) {
  const { id } = await params;

  return <StockItemEditView stockItemId={id} />;
}
