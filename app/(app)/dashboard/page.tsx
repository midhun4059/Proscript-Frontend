import type { Metadata } from "next";

import { DashboardOverview } from "@/features/dashboard/components/dashboard-overview";

export const metadata: Metadata = {
  title: "Dashboard",
};

/**
 * The dashboard reads the in-memory auth session on the client, so this
 * segment intentionally blocks during navigation instead of validating an
 * instant shell. See the Next.js instant navigation guide.
 */
export const instant = false;

export default function DashboardPage() {
  return <DashboardOverview />;
}
