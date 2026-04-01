import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { authAPI } from "./api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem("kappa_token");
    const stored = localStorage.getItem("kappa_user");
    if (token && stored) {
      try {
        setUser(JSON.parse(stored));
        const res = await authAPI.me();
        setUser(res.data);
        localStorage.setItem("kappa_user", JSON.stringify(res.data));
      } catch {
        localStorage.removeItem("kappa_token");
        localStorage.removeItem("kappa_user");
        setUser(null);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = useCallback(async (email, password) => {
    const res = await authAPI.login({ email, password });
    localStorage.setItem("kappa_token", res.data.token);
    localStorage.setItem("kappa_user", JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(async (data) => {
    const res = await authAPI.register(data);
    localStorage.setItem("kappa_token", res.data.token);
    localStorage.setItem("kappa_user", JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("kappa_token");
    localStorage.removeItem("kappa_user");
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

export const useRole = () => {
  const { user } = useAuth();
  return {
    role: user?.role || null,
    isClient: user?.role === "CLIENT",
    isAdmin: user?.role === "ADMIN",
    isDeveloper: user?.role === "DEVELOPER",
    hasAccess: (...roles) => roles.includes(user?.role),
  };
};
