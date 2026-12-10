import { ProtectedShell } from "@/components/auth/protected-shell";

/**
 * Auth state lives in memory on the client, so this segment intentionally
 * blocks on navigation while the session is restored. See the Next.js
 * instant navigation guide.
 */
export const instant = false;

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ProtectedShell>{children}</ProtectedShell>;
}
