import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("creatoriq_token");
    if (!token) {
      setLoading(false);
      return;
    }
    api.get("/auth/me")
      .then((response) => setUser(response.data))
      .catch(() => {
        localStorage.removeItem("creatoriq_token");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password, selectedRole) {
    const response = await api.post("/auth/login", {
      email: email.trim().toLowerCase(),
      password,
      selected_role: selectedRole,
    });
    localStorage.setItem("creatoriq_token", response.data.access_token);
    setUser(response.data.user);
    return response.data.user;
  }

  async function register(name, email, password) {
    await api.post("/auth/register", { name, email, password });
    return login(email, password, "creator");
  }

  function logout() {
    localStorage.removeItem("creatoriq_token");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
