import { createContext, useEffect, useState, useCallback } from "react";
import api, { setAccessToken, getAccessToken } from "../lib/axios";
import { useQueryClient } from "@tanstack/react-query";
import { disconnectSocket } from "../lib/socket";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const { data } = await api.post("/auth/refresh");
        setAccessToken(data.accessToken);

        const meRes = await api.get("/auth/me");
        setUser(meRes.data.user);
        setIsAuthenticated(true);
      } catch {
        setAccessToken(null);
        setUser(null);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
      setIsAuthenticated(false);
      queryClient.clear();
      disconnectSocket(); // session is dead — drop the socket too, or it keeps trying to reconnect with a stale token
    };

    window.addEventListener("auth:sessionExpired", handleSessionExpired);
    return () => window.removeEventListener("auth:sessionExpired", handleSessionExpired);
  }, [queryClient]);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    setAccessToken(data.user.accessToken);
    setUser(data.user);
    setIsAuthenticated(true);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      setAccessToken(null);
      setUser(null);
      setIsAuthenticated(false);
      queryClient.clear();
      disconnectSocket(); // same reason — don't leave a live socket for the next login on this tab
    }
  }, [queryClient]);

  const value = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}