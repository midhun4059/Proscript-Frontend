import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";

import type { Doctor, DoctorsListResponse } from "@/features/doctors/doctors.types";
import type { Patient, PatientsListResponse } from "@/features/patients/patients.types";

import type {
  Appointment,
  AppointmentQueue,
  AppointmentStatus,
  AppointmentsListResponse,
  AppointmentsQuery,
  CreateAppointmentPayload,
  UpdateAppointmentPayload,
} from "./appointments.types";

export async function getAppointments(
  query: AppointmentsQuery = {},
): Promise<AppointmentsListResponse> {
  const response = await apiClient.get<ApiEnvelope<AppointmentsListResponse>>(
    "/appointments",
    { params: query },
  );

  return response.data.data;
}

export async function getAppointmentById(
  appointmentId: string,
): Promise<Appointment> {
  const response = await apiClient.get<ApiEnvelope<Appointment>>(
    `/appointments/${encodeURIComponent(appointmentId)}`,
  );

  return response.data.data;
}

export async function createAppointment(
  payload: CreateAppointmentPayload,
): Promise<{ appointment: Appointment; existingPatient?: boolean }> {
  const response = await apiClient.post<
    ApiEnvelope<{ appointment: Appointment; existingPatient?: boolean }>
  >("/appointments", payload);

  return response.data.data;
}

export async function updateAppointment(
  appointmentId: string,
  payload: UpdateAppointmentPayload,
): Promise<Appointment> {
  const response = await apiClient.patch<ApiEnvelope<Appointment>>(
    `/appointments/${encodeURIComponent(appointmentId)}`,
    payload,
  );

  return response.data.data;
}

export async function updateAppointmentStatus(
  appointmentId: string,
  appointmentStatus: AppointmentStatus,
): Promise<Appointment> {
  const response = await apiClient.patch<ApiEnvelope<Appointment>>(
    `/appointments/${encodeURIComponent(appointmentId)}/status`,
    { appointmentStatus },
  );

  return response.data.data;
}

/**
 * Builds the live consultation queue from the existing filtered list API.
 * Queue order is driven by appointment time (API default sort: earliest first).
 * - In Consultation: current patient in the doctor's cabin.
 * - Next to Consult: earliest arrived patient.
 * - Waiting Lounge: remaining arrived patients behind Next to Consult (max 3 shown).
 */
export async function getAppointmentQueue(
  appointmentDate: string,
): Promise<AppointmentQueue> {
  const [inConsultation, arrived] = await Promise.all([
    getAppointments({
      page: 1,
      limit: 100,
      appointmentDate,
      appointmentStatus: "In Consultation",
    }),
    getAppointments({
      page: 1,
      limit: 4,
      appointmentDate,
      appointmentStatus: "Arrived",
    }),
  ]);

  const currentInConsultation =
    [...inConsultation.appointments].sort((first, second) => {
      const firstUpdated = first.updatedAt ? Date.parse(first.updatedAt) : 0;
      const secondUpdated = second.updatedAt ? Date.parse(second.updatedAt) : 0;

      return secondUpdated - firstUpdated;
    })[0] ?? null;
  const nextPatient = arrived.appointments[0] ?? null;
  const waitingPatients = arrived.appointments.slice(1, 4);
  const waitingCount = Math.max(
    arrived.pagination.totalAppointments - (nextPatient ? 1 : 0),
    0,
  );

  return {
    date: appointmentDate,
    inConsultation: currentInConsultation,
    nextPatient,
    waitingPatients,
    waitingCount,
  };
}

export async function deleteAppointment(
  appointmentId: string,
): Promise<{ appointmentId: string; deletedAt?: string }> {
  const response = await apiClient.delete<
    ApiEnvelope<{ appointmentId: string; deletedAt?: string }>
  >(`/appointments/${encodeURIComponent(appointmentId)}`);

  return response.data.data;
}

export async function searchPatients(search: string): Promise<Patient[]> {
  const response = await apiClient.get<ApiEnvelope<PatientsListResponse>>("/patients", {
    params: { search, page: 1, limit: 10 },
  });
  const result = response.data?.data;

  if (!result || !Array.isArray(result.patients)) {
    throw new Error("The patient search returned an empty response. Please try again.");
  }

  return result.patients;
}

export async function searchDoctors(search: string): Promise<Doctor[]> {
  const response = await apiClient.get<ApiEnvelope<DoctorsListResponse>>("/doctors", {
    params: { search, page: 1, limit: 10 },
  });
  const result = response.data?.data;

  if (!result || !Array.isArray(result.doctors)) {
    throw new Error("The doctor search returned an empty response. Please try again.");
  }

  return result.doctors;
}

export async function getPatientById(patientId: string): Promise<Patient> {
  const response = await apiClient.get<ApiEnvelope<Patient>>(
    `/patients/${encodeURIComponent(patientId)}`,
  );
  return response.data.data;
}

export async function getDoctorById(doctorId: string): Promise<Doctor> {
  const response = await apiClient.get<ApiEnvelope<Doctor>>(
    `/doctors/${encodeURIComponent(doctorId)}`,
  );
  return response.data.data;
}
