import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authAPI } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("token")));

  const persistSession = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    if (nextToken) {
      localStorage.setItem("token", nextToken);
    } else {
      localStorage.removeItem("token");
    }
    if (nextUser) {
      localStorage.setItem("user", JSON.stringify(nextUser));
    } else {
      localStorage.removeItem("user");
    }
  }, []);

  const logout = useCallback(() => {
    persistSession(null, null);
  }, [persistSession]);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem("token");
    if (!storedToken) {
      persistSession(null, null);
      setLoading(false);
      return null;
    }

    try {
      const data = await authAPI.getMe();
      persistSession(storedToken, data.user);
      return data.user;
    } catch (error) {
      if (error.status === 401) {
        persistSession(null, null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [persistSession]);

  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    if (!storedToken) return;

    let active = true;
    const validateSession = async () => {
      try {
        const data = await authAPI.getMe();
        if (active) {
          persistSession(storedToken, data.user);
        }
      } catch (error) {
        if (active && error.status === 401) {
          persistSession(null, null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    validateSession();
    return () => {
      active = false;
    };
  }, [persistSession]);

  const login = useCallback(
    async (credentials) => {
      const data = await authAPI.login(credentials);
      persistSession(data.token, data.user);
      return data;
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const data = await authAPI.register(payload);
      if (data.token && data.user) {
        persistSession(data.token, data.user);
      }
      return data;
    },
    [persistSession]
  );

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
    localStorage.setItem("user", JSON.stringify(nextUser));
  }, []);

  const toggleSavedItem = useCallback(
    async (itemId) => {
      const data = await authAPI.toggleSavedItem(itemId);
      setUser((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, savedItems: data.savedItems };
        localStorage.setItem("user", JSON.stringify(updated));
        return updated;
      });
      return data;
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === "admin",
        login,
        register,
        logout,
        refreshUser,
        updateUser,
        toggleSavedItem,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
