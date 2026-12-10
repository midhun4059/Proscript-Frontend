import type { Metadata } from "next";

import { ModulePlaceholder } from "@/features/permissions/components/module-placeholder";

export const metadata: Metadata = {
  title: "Module",
};

/**
 * Module screens are permission-guarded on the client, so this segment
 * intentionally blocks during navigation instead of validating an instant
 * shell. See the Next.js instant navigation guide.
 */
export const instant = false;

export default async function ModulePage({
  params,
}: {
  params: Promise<{ moduleKey: string }>;
}) {
  const { moduleKey } = await params;

  return <ModulePlaceholder moduleKey={moduleKey} />;
}
