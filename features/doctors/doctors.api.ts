import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";

import type { UserOption } from "./doctors.types";
import type {
  Doctor,
  DoctorPayload,
  DoctorUpdatePayload,
  DoctorsListResponse,
  DoctorsQuery,
} from "./doctors.types";

export async function getDoctors(
  query: DoctorsQuery = {},
): Promise<DoctorsListResponse> {
  const response = await apiClient.get<ApiEnvelope<DoctorsListResponse>>(
    "/doctors",
    { params: query },
  );
  const result = response.data?.data;

  if (
    !result ||
    !Array.isArray(result.doctors) ||
    !result.pagination ||
    typeof result.pagination.totalDoctors !== "number"
  ) {
    throw new Error(
      "The doctors list could not be loaded because the server returned an empty response. Please refresh the page and try again.",
    );
  }

  return result;
}

export async function getDoctorById(doctorId: string): Promise<Doctor> {
  const response = await apiClient.get<ApiEnvelope<Doctor>>(
    `/doctors/${encodeURIComponent(doctorId)}`,
  );

  return response.data.data;
}

export async function createDoctor(payload: DoctorPayload): Promise<Doctor> {
  const response = await apiClient.post<ApiEnvelope<Doctor>>(
    "/doctors",
    payload,
  );

  return response.data.data;
}

export async function updateDoctor(
  doctorId: string,
  payload: DoctorUpdatePayload,
): Promise<Doctor> {
  const response = await apiClient.patch<ApiEnvelope<Doctor>>(
    `/doctors/${encodeURIComponent(doctorId)}`,
    payload,
  );

  return response.data.data;
}

export async function updateDoctorStatus(
  doctorId: string,
  isActive: boolean,
): Promise<Doctor> {
  const response = await apiClient.patch<ApiEnvelope<Doctor>>(
    `/doctors/${encodeURIComponent(doctorId)}/status`,
    { isActive },
  );

  return response.data.data;
}

export async function searchUsers(search: string): Promise<UserOption[]> {
  const response = await apiClient.get<ApiEnvelope<UserOption[]>>("/users", {
    params: { search, limit: 10 },
  });

  return response.data.data;
}
