import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AuthGuard } from "@/components/platform/auth-guard";
import { CreativeShell } from "@/components/platform/shells/creative-shell";

export const Route = createFileRoute("/apps/creative")({
  component: CreativeLayout,
});

function CreativeLayout() {
  return (
    <AuthGuard>
      <CreativeShell>
        <Outlet />
      </CreativeShell>
    </AuthGuard>
  );
}
