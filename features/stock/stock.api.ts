import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";

import type {
  CreateStockBatchPayload,
  CreateStockItemPayload,
  StockBatch,
  StockBatchesListResponse,
  StockBatchesQuery,
  StockItem,
  StockItemsListResponse,
  StockItemsQuery,
  StockOverview,
  UpdateStockBatchPayload,
  UpdateStockItemPayload,
} from "./stock.types";

export async function getStockItems(
  query: StockItemsQuery = {},
): Promise<StockItemsListResponse> {
  const response = await apiClient.get<ApiEnvelope<StockItemsListResponse>>(
    "/stock-items",
    { params: query },
  );

  return response.data.data;
}

export async function searchStockItems(search: string): Promise<StockItem[]> {
  const result = await getStockItems({
    page: 1,
    limit: 10,
    search,
    isActive: true,
  });

  return result.stockItems;
}

// Searches every stock item, including inactive ones, for the batches filter.
export async function searchStockItemsForFilter(
  search: string,
): Promise<StockItem[]> {
  const result = await getStockItems({
    page: 1,
    limit: 10,
    search,
  });

  return result.stockItems;
}

export async function getStockItemById(stockItemId: string): Promise<StockItem> {
  const response = await apiClient.get<ApiEnvelope<StockItem>>(
    `/stock-items/${encodeURIComponent(stockItemId)}`,
  );

  return response.data.data;
}

export async function createStockItem(
  payload: CreateStockItemPayload,
): Promise<StockItem> {
  const response = await apiClient.post<ApiEnvelope<StockItem>>(
    "/stock-items",
    payload,
  );

  return response.data.data;
}

export async function updateStockItem(
  stockItemId: string,
  payload: UpdateStockItemPayload,
): Promise<StockItem> {
  const response = await apiClient.patch<ApiEnvelope<StockItem>>(
    `/stock-items/${encodeURIComponent(stockItemId)}`,
    payload,
  );

  return response.data.data;
}

export async function updateStockItemStatus(
  stockItemId: string,
  isActive: boolean,
): Promise<StockItem> {
  const response = await apiClient.patch<ApiEnvelope<StockItem>>(
    `/stock-items/${encodeURIComponent(stockItemId)}/status`,
    { isActive },
  );

  return response.data.data;
}

export async function getStockBatches(
  query: StockBatchesQuery = {},
): Promise<StockBatchesListResponse> {
  const response = await apiClient.get<ApiEnvelope<StockBatchesListResponse>>(
    "/stock-batches",
    { params: query },
  );

  return response.data.data;
}

export async function getStockBatchesForItem(
  stockItemId: string,
): Promise<StockBatch[]> {
  const batches: StockBatch[] = [];
  let page = 1;

  while (true) {
    const result = await getStockBatches({
      page,
      limit: 100,
      stockItemId,
    });
    batches.push(...result.stockBatches);

    if (page >= result.pagination.totalPages) {
      break;
    }

    page += 1;
  }

  return batches;
}

export async function getStockBatchById(
  stockBatchId: string,
): Promise<StockBatch> {
  const response = await apiClient.get<ApiEnvelope<StockBatch>>(
    `/stock-batches/${encodeURIComponent(stockBatchId)}`,
  );

  return response.data.data;
}

export async function createStockBatch(
  payload: CreateStockBatchPayload,
): Promise<StockBatch> {
  const response = await apiClient.post<ApiEnvelope<StockBatch>>(
    "/stock-batches",
    payload,
  );

  return response.data.data;
}

export async function updateStockBatch(
  stockBatchId: string,
  payload: UpdateStockBatchPayload,
): Promise<StockBatch> {
  const response = await apiClient.patch<ApiEnvelope<StockBatch>>(
    `/stock-batches/${encodeURIComponent(stockBatchId)}`,
    payload,
  );

  return response.data.data;
}

export async function getStockOverview(): Promise<StockOverview> {
  const response = await apiClient.get<ApiEnvelope<StockOverview>>(
    "/stock-items/overview",
  );

  return response.data.data;
}
