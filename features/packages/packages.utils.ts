import type {
  CreatePackagePayload,
  MedicinePackage,
  PackageMedicineRef,
  UpdatePackagePayload,
} from "./packages.types";
import type { PackageFormValues } from "./packages.validation";

export function getPackageMedicineRefs(
  pkg: MedicinePackage,
): PackageMedicineRef[] {
  return pkg.medicineIds.filter(
    (medicine): medicine is PackageMedicineRef =>
      typeof medicine === "object" && medicine !== null,
  );
}

export function getPackageMedicineIds(pkg: MedicinePackage): string[] {
  return pkg.medicineIds.map((medicine) =>
    typeof medicine === "string" ? medicine : medicine._id,
  );
}

export function toPackageFormValues(
  pkg: MedicinePackage,
): PackageFormValues {
  return {
    packageName: pkg.packageName,
    description: pkg.description ?? "",
    medicineIds: getPackageMedicineIds(pkg),
  };
}

export function toCreatePackagePayload(
  values: PackageFormValues,
): CreatePackagePayload {
  return {
    packageName: values.packageName.trim(),
    medicineIds: values.medicineIds,
    description: values.description.trim(),
  };
}

export function toUpdatePackagePayload(
  values: PackageFormValues,
  original: MedicinePackage,
): UpdatePackagePayload {
  const payload: UpdatePackagePayload = {};
  const packageName = values.packageName.trim();
  const description = values.description.trim();
  const originalMedicineIds = getPackageMedicineIds(original);

  if (packageName !== original.packageName) {
    payload.packageName = packageName;
  }

  if (description !== (original.description ?? "")) {
    payload.description = description;
  }

  if (
    values.medicineIds.length !== originalMedicineIds.length ||
    values.medicineIds.some(
      (medicineId, index) => medicineId !== originalMedicineIds[index],
    )
  ) {
    payload.medicineIds = values.medicineIds;
  }

  return payload;
}
