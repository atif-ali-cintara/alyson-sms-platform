import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGuard } from "@/components/platform/auth-guard";
import { AutopilotShell } from "@/components/platform/shells/autopilot-shell";

export const Route = createFileRoute("/apps/autopilot")({
  component: AutopilotLayout,
});

function AutopilotLayout() {
  return (
    <AuthGuard>
      <AutopilotShell>
        <Outlet />
      </AutopilotShell>
    </AuthGuard>
  );
}
