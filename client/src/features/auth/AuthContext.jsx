import { createContext, useContext, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authService } from "../../services/authService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const qc = useQueryClient();
  const { data: user, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => authService.me().catch((e) => { if (e.status === 401) return null; throw e; }),
    staleTime: 60_000,
  });
  const value = useMemo(
    () => ({
      user: user ?? null,
      isLoading,
      isAdmin: user?.role === "ADMIN",
      async login(email, password) {
        const u = await authService.login(email, password);
        qc.setQueryData(["me"], u);
        return u;
      },
      async logout() {
        try { await authService.logout(); } finally {
          qc.setQueryData(["me"], null);
          qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" && q.queryKey[0] !== "settings" });
        }
      },
      setUser: (u) => qc.setQueryData(["me"], u),
    }),
    [user, isLoading, qc],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
