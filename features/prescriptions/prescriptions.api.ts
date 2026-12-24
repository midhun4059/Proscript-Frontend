import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";

import type {
  CreatePrescriptionPayload,
  Prescription,
  PrescriptionDeleteResult,
  PrescriptionHistoryItem,
  PrescriptionOverview,
  PrescriptionsListResponse,
  PrescriptionsQuery,
  UpdatePrescriptionPayload,
} from "./prescriptions.types";

export async function getPrescriptions(
  query: PrescriptionsQuery = {},
): Promise<PrescriptionsListResponse> {
  const response = await apiClient.get<ApiEnvelope<PrescriptionsListResponse>>(
    "/prescriptions",
    { params: query },
  );

  return response.data.data;
}

export async function getPrescriptionHistory(
  patientId: string,
  signal?: AbortSignal,
): Promise<PrescriptionHistoryItem[]> {
  const response = await apiClient.get<ApiEnvelope<PrescriptionHistoryItem[]>>(
    `/prescriptions/patient/${encodeURIComponent(patientId)}/history`,
    { signal },
  );

  const history = response.data?.data;

  return Array.isArray(history) ? history : [];
}

export async function getPrescriptionById(
  prescriptionId: string,
  signal?: AbortSignal,
): Promise<Prescription> {
  const response = await apiClient.get<ApiEnvelope<Prescription>>(
    `/prescriptions/${encodeURIComponent(prescriptionId)}`,
    { signal },
  );

  return response.data.data;
}

export async function createPrescription(
  payload: CreatePrescriptionPayload,
): Promise<Prescription> {
  const response = await apiClient.post<ApiEnvelope<Prescription>>(
    "/prescriptions",
    payload,
  );

  return response.data.data;
}

export async function updatePrescription(
  prescriptionId: string,
  payload: UpdatePrescriptionPayload,
): Promise<Prescription> {
  const response = await apiClient.patch<ApiEnvelope<Prescription>>(
    `/prescriptions/${encodeURIComponent(prescriptionId)}`,
    payload,
  );

  return response.data.data;
}

export async function deletePrescription(
  prescriptionId: string,
): Promise<PrescriptionDeleteResult> {
  const response = await apiClient.delete<
    ApiEnvelope<PrescriptionDeleteResult>
  >(`/prescriptions/${encodeURIComponent(prescriptionId)}`);

  return response.data.data;
}

/**
 * The prescriptions backend has no dedicated overview endpoint yet. The list
 * endpoint's pagination metadata gives us totals without loading records by
 * requesting a single item per status.
 */
export async function getPrescriptionsOverview(): Promise<PrescriptionOverview> {
  const [all, draft, finalized] = await Promise.all([
    getPrescriptions({ page: 1, limit: 1 }),
    getPrescriptions({ page: 1, limit: 1, prescriptionStatus: "draft" }),
    getPrescriptions({ page: 1, limit: 1, prescriptionStatus: "finalized" }),
  ]);

  return {
    totalPrescriptions: all.pagination.totalPrescriptions,
    draftPrescriptions: draft.pagination.totalPrescriptions,
    finalizedPrescriptions: finalized.pagination.totalPrescriptions,
  };
}
