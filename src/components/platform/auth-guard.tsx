import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth/context";
import { PageLoading } from "@/products/analyst/components/page-loading";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      void navigate({ to: "/auth/login" });
    }
  }, [user, loading, navigate]);

  if (loading) return <PageLoading />;
  if (!user) return <PageLoading />;
  return <>{children}</>;
}
