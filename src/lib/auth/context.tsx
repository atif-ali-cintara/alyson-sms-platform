import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { isAuthBypassed } from "./bypass";
import { clearSession, getSession, setSession, signIn as demoSignIn, signUp as demoSignUp, type PlatformUser } from "./session";

const DEMO_USER: PlatformUser = {
  id: "usr_demo",
  email: "demo@alyson.ai",
  name: "Demo User",
};

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  provider: "supabase" | "demo";
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isSupabase: boolean;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signUp: (email: string, password: string, name: string) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  bypassAuth: () => AuthUser;
  authBypassed: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function fromSupabaseUser(u: User): AuthUser {
  return {
    id: u.id,
    email: u.email ?? "",
    name: (u.user_metadata?.full_name as string) || u.email?.split("@")[0] || "User",
    provider: "supabase",
  };
}

function fromDemoUser(u: PlatformUser): AuthUser {
  return { ...u, provider: "demo" };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const isSupabase = isSupabaseConfigured();

  useEffect(() => {
    let mounted = true;

    async function init() {
      if (isAuthBypassed()) {
        setSession(DEMO_USER);
        if (mounted) {
          setUser(fromDemoUser(DEMO_USER));
          setLoading(false);
        }
        return;
      }
      if (isSupabase) {
        const { data } = await supabase.auth.getSession();
        if (mounted && data.session?.user) {
          setUser(fromSupabaseUser(data.session.user));
        }
        const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
          if (!mounted) return;
          setUser(session?.user ? fromSupabaseUser(session.user) : null);
        });
        setLoading(false);
        return () => sub.subscription.unsubscribe();
      }
      if (mounted) {
        const demo = getSession();
        setUser(demo ? fromDemoUser(demo) : null);
        setLoading(false);
      }
    }

    void init();
    return () => {
      mounted = false;
    };
  }, [isSupabase]);

  const value: AuthContextValue = {
    user,
    loading,
    isSupabase,
    signIn: async (email, password) => {
      if (isSupabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const u = fromSupabaseUser(data.user);
        setUser(u);
        return u;
      }
      const u = fromDemoUser(demoSignIn(email, password));
      setUser(u);
      return u;
    },
    signUp: async (email, password, name) => {
      if (isSupabase) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } },
        });
        if (error) throw error;
        if (!data.user) throw new Error("Sign up failed — check your email for confirmation.");
        const u = fromSupabaseUser(data.user);
        setUser(u);
        return u;
      }
      const u = fromDemoUser(demoSignUp(email, password, name));
      setUser(u);
      return u;
    },
    signOut: async () => {
      if (isAuthBypassed()) return;
      if (isSupabase) await supabase.auth.signOut();
      else clearSession();
      setUser(null);
    },
    bypassAuth: () => {
      const u = fromDemoUser(demoSignIn(DEMO_USER.email, "bypass"));
      setUser(u);
      return u;
    },
    authBypassed: isAuthBypassed(),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
