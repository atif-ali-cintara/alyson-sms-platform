import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGuard } from "@/components/platform/auth-guard";
import { DomainsShell } from "@/components/platform/shells/domains-shell";

export const Route = createFileRoute("/apps/domains")({
  component: DomainsLayout,
});

function DomainsLayout() {
  return (
    <AuthGuard>
      <DomainsShell>
        <Outlet />
      </DomainsShell>
    </AuthGuard>
  );
}
