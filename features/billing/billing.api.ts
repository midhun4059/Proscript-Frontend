import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";

import type {
  BillDetail,
  BillingOverview,
  BillsListResponse,
  BillsQuery,
  CheckoutBillPayload,
} from "./billing.types";

export async function getBills(
  query: BillsQuery = {},
): Promise<BillsListResponse> {
  const response = await apiClient.get<ApiEnvelope<BillsListResponse>>(
    "/bills",
    { params: query },
  );

  return response.data.data;
}

export async function getBillsOverview(): Promise<BillingOverview> {
  const response = await apiClient.get<ApiEnvelope<BillingOverview>>(
    "/bills/overview",
  );

  return response.data.data;
}

export async function getBillById(
  billId: string,
  signal?: AbortSignal,
): Promise<BillDetail> {
  const response = await apiClient.get<ApiEnvelope<BillDetail>>(
    `/bills/${encodeURIComponent(billId)}`,
    { signal },
  );

  return response.data.data;
}

/** Idempotently ensures a draft receipt exists for the given prescription. */
export async function createBillForPrescription(
  prescriptionId: string,
): Promise<BillDetail> {
  const response = await apiClient.post<ApiEnvelope<BillDetail>>("/bills", {
    prescriptionId,
  });

  return response.data.data;
}

export async function checkoutBill(
  billId: string,
  payload: CheckoutBillPayload,
): Promise<BillDetail> {
  const response = await apiClient.post<ApiEnvelope<BillDetail>>(
    `/bills/${encodeURIComponent(billId)}/checkout`,
    payload,
  );

  return response.data.data;
}

export async function reopenBill(billId: string): Promise<BillDetail> {
  const response = await apiClient.post<ApiEnvelope<BillDetail>>(
    `/bills/${encodeURIComponent(billId)}/void`,
  );

  return response.data.data;
}
