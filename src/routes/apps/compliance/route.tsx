import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGuard } from "@/components/platform/auth-guard";
import { ComplianceShell } from "@/components/platform/shells/compliance-shell";

export const Route = createFileRoute("/apps/compliance")({
  component: ComplianceLayout,
});

function ComplianceLayout() {
  return (
    <AuthGuard>
      <ComplianceShell>
        <Outlet />
      </ComplianceShell>
    </AuthGuard>
  );
}
