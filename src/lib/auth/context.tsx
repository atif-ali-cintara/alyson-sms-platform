import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { clearSession, getSession, signIn as doSignIn, signUp as doSignUp, type PlatformUser } from "./session";

interface AuthContextValue {
  user: PlatformUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => PlatformUser;
  signUp: (email: string, password: string, name: string) => PlatformUser;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PlatformUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(getSession());
    setLoading(false);
  }, []);

  const value: AuthContextValue = {
    user,
    loading,
    signIn: (email, password) => {
      const u = doSignIn(email, password);
      setUser(u);
      return u;
    },
    signUp: (email, password, name) => {
      const u = doSignUp(email, password, name);
      setUser(u);
      return u;
    },
    signOut: () => {
      clearSession();
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
