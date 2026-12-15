import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";

import type {
  Patient,
  PatientPayload,
  PatientsListResponse,
  PatientsQuery,
} from "./patients.types";

export async function getPatients(
  query: PatientsQuery = {},
): Promise<PatientsListResponse> {
  const response = await apiClient.get<ApiEnvelope<PatientsListResponse>>(
    "/patients",
    { params: query },
  );

  return response.data.data;
}

export async function getPatientById(patientId: string): Promise<Patient> {
  const response = await apiClient.get<ApiEnvelope<Patient>>(
    `/patients/${encodeURIComponent(patientId)}`,
  );

  return response.data.data;
}

export async function createPatient(payload: PatientPayload): Promise<Patient> {
  const response = await apiClient.post<ApiEnvelope<Patient>>(
    "/patients",
    payload,
  );

  return response.data.data;
}

export async function updatePatient(
  patientId: string,
  payload: Partial<PatientPayload>,
): Promise<{ patient: Patient; changed: boolean; message: string } | Patient> {
  const response = await apiClient.patch<ApiEnvelope<Patient | { patient: Patient; changed: boolean; message: string }>>(
    `/patients/${encodeURIComponent(patientId)}`,
    payload,
  );

  return response.data.data;
}

export async function updatePatientStatus(
  patientId: string,
  isActive: boolean,
): Promise<Patient> {
  const response = await apiClient.patch<ApiEnvelope<Patient>>(
    `/patients/${encodeURIComponent(patientId)}/status`,
    { isActive },
  );

  return response.data.data;
}

export async function deletePatient(patientId: string): Promise<void> {
  await apiClient.delete(`/patients/${encodeURIComponent(patientId)}`);
}
