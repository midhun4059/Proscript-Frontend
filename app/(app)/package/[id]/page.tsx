import type { Metadata } from "next";

import { PackageModuleGuard } from "@/features/packages/components/package-module-guard";
import { PackageDetailView } from "@/features/packages/components/package-detail-view";

export const metadata: Metadata = {
  title: "Package details",
};

export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
};

export default async function PackageDetailPage({ params }: Props) {
  const { id } = await params;

  return (
    <PackageModuleGuard>
      <PackageDetailView packageId={id} />
    </PackageModuleGuard>
  );
}
