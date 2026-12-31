import axios from "axios";

// In development, Vite proxies /api to FastAPI. This avoids CORS and
// localhost/127.0.0.1 origin mismatches in the browser.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("creatoriq_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
