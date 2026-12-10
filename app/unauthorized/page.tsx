import type { Metadata } from "next";

import { UnauthorizedView } from "@/features/auth/components/unauthorized-view";

export const metadata: Metadata = {
  title: "Access blocked",
};

export const instant = false;

export default function UnauthorizedPage() {
  return <UnauthorizedView />;
}
