import { createContext, useContext, useCallback, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/products/analyst/lib/api";
import { getStoredUserId, setStoredUserId } from "@/products/analyst/lib/user-session";
import type { AppUser } from "@/products/analyst/lib/user-types";

type UserContextValue = {
  user: AppUser | null;
  privileges: string[];
  isAdmin: boolean;
  isLoading: boolean;
  switchUser: (userId: number) => void;
  refreshUser: () => void;
  hasPrivilege: (key: string) => boolean;
};

const UserContext = createContext<UserContextValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [userId, setUserId] = useState(getStoredUserId);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["currentUser", userId],
    queryFn: api.currentUser,
  });

  const switchUser = useCallback(
    (id: number) => {
      setStoredUserId(id);
      setUserId(id);
      void qc.invalidateQueries();
    },
    [qc],
  );

  const refreshUser = useCallback(() => {
    void refetch();
  }, [refetch]);

  useEffect(() => {
    setUserId(getStoredUserId());
  }, []);

  const privileges = data?.privileges ?? [];
  const user = data?.user ?? null;

  return (
    <UserContext.Provider
      value={{
        user,
        privileges,
        isAdmin: user?.role === "admin",
        isLoading,
        switchUser,
        refreshUser,
        hasPrivilege: (key) => privileges.includes(key),
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used within UserProvider");
  return ctx;
}
