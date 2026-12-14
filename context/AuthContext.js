import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api, { SESSION_KEY } from "@/lib/api";

const AuthContext = createContext(null);

const read = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (saved?.token && saved?.user) return saved;
    // Sessions saved by the previous version of the site: { ...user, token }.
    const legacy = JSON.parse(localStorage.getItem("user") || "null");
    if (legacy?.token) {
      const { token, ...user } = legacy;
      localStorage.removeItem("user");
      return { token, user };
    }
  } catch {}
  return null;
};

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);

  const save = useCallback((next) => {
    setSession(next);
    if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else localStorage.removeItem(SESSION_KEY);
  }, []);

  useEffect(() => {
    const saved = read();
    setSession(saved);
    setReady(true);
    if (saved) {
      // Refresh the profile (role or name may have changed since last visit).
      api
        .get("/api/auth/profile")
        .then(({ data }) => save({ ...saved, user: data.user }))
        .catch(() => {});
    }
  }, [save]);

  useEffect(() => {
    const onUnauthorized = () => {
      if (localStorage.getItem(SESSION_KEY)) save(null);
    };
    window.addEventListener("restu:unauthorized", onUnauthorized);
    return () => window.removeEventListener("restu:unauthorized", onUnauthorized);
  }, [save]);

  const login = async (email, password) => {
    const { data } = await api.post("/api/auth/login", { email, password });
    save({ token: data.token, user: data.user });
    return data.user;
  };

  const adopt = (data) => save({ token: data.token, user: data.user });
  const updateUser = (user) => save({ ...session, user });
  const logout = () => save(null);

  return (
    <AuthContext.Provider
      value={{ user: session?.user || null, token: session?.token || null, ready, login, adopt, updateUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
