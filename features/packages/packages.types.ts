export type PackageMedicineRef = {
  _id: string;
  medicineName: string;
  medicineType: string;
  route: string;
  isAvailableInClinic: boolean;
  isActive: boolean;
};

export type MedicinePackage = {
  _id: string;
  packageCode: string;
  packageName: string;
  /** Populated on GET/PATCH; raw id strings on POST create. */
  medicineIds: Array<PackageMedicineRef | string>;
  description: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type PackagePagination = {
  totalItems: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
};

export type PackagesListResponse = {
  packages: MedicinePackage[];
  pagination: PackagePagination;
};

export type PackagesQuery = {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
};

export type CreatePackagePayload = {
  packageName: string;
  medicineIds: string[];
  description?: string;
};

export type UpdatePackagePayload = Partial<CreatePackagePayload>;

export type PackageStatusResult = {
  changed: boolean;
  package: MedicinePackage;
};

export type PackageOverview = {
  totalPackages: number;
  activePackages: number;
  inactivePackages: number;
};
