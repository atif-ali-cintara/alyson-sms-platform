import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth/context";
import { isAuthBypassed } from "@/lib/auth/bypass";
import { PageLoading } from "@/products/analyst/components/page-loading";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const bypassed = isAuthBypassed();
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (bypassed) return;
    if (!loading && !user) {
      void navigate({ to: "/auth/login" });
    }
  }, [bypassed, user, loading, navigate]);

  if (bypassed) return <>{children}</>;
  if (loading) return <PageLoading />;
  if (!user) return <PageLoading />;
  return <>{children}</>;
}
