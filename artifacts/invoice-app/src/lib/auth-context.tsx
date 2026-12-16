import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";

const apiBase = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api`;

interface AuthContextValue {
  isLoaded: boolean;
  isSignedIn: boolean;
  username: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [username, setUsername] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${apiBase}/auth/me`, {
      credentials: "include",
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : { authenticated: false, username: null }))
      .then((data: { authenticated?: boolean; username?: string | null }) => {
        if (!active) return;
        const authed = Boolean(data?.authenticated);
        setIsSignedIn(authed);
        setUsername(authed && typeof data.username === "string" ? data.username : null);
      })
      .catch(() => {
        if (!active) return;
        setIsSignedIn(false);
        setUsername(null);
      })
      .finally(() => {
        if (active) setIsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (inputUsername: string, password: string) => {
    const response = await fetch(`${apiBase}/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: inputUsername, password }),
    });
    const data = (await response.json().catch(() => ({}))) as {
      authenticated?: boolean;
      username?: string | null;
      message?: string;
    };
    if (!response.ok || !data.authenticated) {
      throw new Error(data.message || "Invalid username or password.");
    }
    setIsSignedIn(true);
    setUsername(typeof data.username === "string" ? data.username : inputUsername.trim());
    setIsLoaded(true);
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch(`${apiBase}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setIsSignedIn(false);
      setUsername(null);
      queryClient.clear();
    }
  }, [queryClient]);

  return (
    <AuthContext.Provider
      value={{
        isLoaded,
        isSignedIn,
        username,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
