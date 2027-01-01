import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthContext } from "./authContextDefinition";
import { authService } from "../services/authService";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    authService
      .me()
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status !== 401 && err.status !== 0) setError(err.message);
        setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authService.register(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await authService.updateProfile(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const googleLogin = useCallback(async (credential) => {
    const data = await authService.googleLogin(credential);
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo(
    () => ({ user, loading, error, login, register, logout, updateProfile, googleLogin }),
    [user, loading, error, login, register, logout, updateProfile, googleLogin]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
