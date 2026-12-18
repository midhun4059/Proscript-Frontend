import type { Metadata } from "next";

import { PackageModuleGuard } from "@/features/packages/components/package-module-guard";
import { PackageEditView } from "@/features/packages/components/package-edit-view";

export const metadata: Metadata = {
  title: "Edit package",
};

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditPackagePage({ params }: Props) {
  const { id } = await params;

  return (
    <PackageModuleGuard>
      <PackageEditView packageId={id} />
    </PackageModuleGuard>
  );
}
