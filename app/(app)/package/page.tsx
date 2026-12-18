import type { Metadata } from "next";

import { PackageModuleGuard } from "@/features/packages/components/package-module-guard";
import { PackagesView } from "@/features/packages/components/packages-view";

export const metadata: Metadata = {
  title: "Packages",
};

export const instant = false;

export default function PackagesPage() {
  return (
    <PackageModuleGuard>
      <PackagesView />
    </PackageModuleGuard>
  );
}
