import type { Metadata } from "next";

import { PackageModuleGuard } from "@/features/packages/components/package-module-guard";
import { PackageCreateView } from "@/features/packages/components/package-create-view";

export const metadata: Metadata = {
  title: "Add package",
};

export const instant = false;

export default function NewPackagePage() {
  return (
    <PackageModuleGuard>
      <PackageCreateView />
    </PackageModuleGuard>
  );
}
