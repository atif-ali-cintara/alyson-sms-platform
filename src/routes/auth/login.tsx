import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth/context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth/login")({
  head: () => ({ meta: [{ title: "Sign in · Alyson SMS Platform" }] }),
  component: LoginPage,
});

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { signIn, user, isSupabase, bypassAuth } = useAuth();
  const navigate = useNavigate();

  if (user) {
    void navigate({ to: "/" });
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await signIn(email, password);
      toast.success("Welcome back!");
      void navigate({ to: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src="/alyson-logo.svg" alt="Alyson" className="mx-auto h-14 w-14 rounded-xl" />
          <h1 className="mt-4 text-2xl font-bold">Sign in to Alyson</h1>
          <p className="mt-1 text-sm text-muted-foreground">Access all SMS products from one place</p>
          {isSupabase && <p className="mt-1 text-xs text-muted-foreground">Secured by Supabase Auth</p>}
        </div>
        <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <Button type="submit" className="w-full">Sign in</Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => {
              bypassAuth();
              toast.success("Entered as demo user");
              void navigate({ to: "/" });
            }}
          >
            Continue without signing in
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            No account?{" "}
            <Link to="/auth/signup" className="font-medium text-primary hover:underline">Create one</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
