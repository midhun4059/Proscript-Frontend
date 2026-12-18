import { apiClient } from "@/lib/api/client";
import type { ApiEnvelope } from "@/lib/api/errors";
import { getMedicinesList } from "@/features/medicines/medicines.api";
import type { Medicine } from "@/features/medicines/medicines.types";

import type {
  CreatePackagePayload,
  MedicinePackage,
  PackageOverview,
  PackagesListResponse,
  PackagesQuery,
  PackageStatusResult,
  UpdatePackagePayload,
} from "./packages.types";

export async function getPackagesList(
  query: PackagesQuery = {},
): Promise<PackagesListResponse> {
  const response = await apiClient.get<ApiEnvelope<PackagesListResponse>>(
    "/packages",
    { params: query },
  );

  return response.data.data;
}

export async function getPackageById(
  packageId: string,
): Promise<MedicinePackage> {
  const response = await apiClient.get<ApiEnvelope<MedicinePackage>>(
    `/packages/${encodeURIComponent(packageId)}`,
  );

  return response.data.data;
}

export async function createPackage(
  payload: CreatePackagePayload,
): Promise<MedicinePackage> {
  const response = await apiClient.post<ApiEnvelope<MedicinePackage>>(
    "/packages",
    payload,
  );

  return response.data.data;
}

export async function updatePackage(
  packageId: string,
  payload: UpdatePackagePayload,
): Promise<MedicinePackage> {
  const response = await apiClient.patch<
    ApiEnvelope<{ changed: boolean; package: MedicinePackage }>
  >(`/packages/${encodeURIComponent(packageId)}`, payload);

  return response.data.data.package;
}

export async function updatePackageStatus(
  packageId: string,
  isActive: boolean,
): Promise<MedicinePackage> {
  const response = await apiClient.patch<ApiEnvelope<PackageStatusResult>>(
    `/packages/${encodeURIComponent(packageId)}/status`,
    { isActive },
  );

  return response.data.data.package;
}

/**
 * Active medicines that can be added to a package. Search runs on the
 * medicine name; the backend rejects inactive medicines.
 */
export async function searchPackageMedicines(
  search: string,
): Promise<Medicine[]> {
  const result = await getMedicinesList({
    page: 1,
    limit: 10,
    search,
    isActive: true,
  });

  return result.medicines;
}

export async function getPackageOverview(): Promise<PackageOverview> {
  const response = await apiClient.get<ApiEnvelope<PackageOverview>>(
    "/packages/overview",
  );

  return response.data.data;
}
