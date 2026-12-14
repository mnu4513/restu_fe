import axios from "axios";
import { API_URL } from "./config";

export const SESSION_KEY = "restu.session";

const api = axios.create({ baseURL: API_URL, timeout: 20000 });

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    try {
      const token = JSON.parse(localStorage.getItem(SESSION_KEY) || "null")?.token;
      if (token) config.headers.Authorization = `Bearer ${token}`;
    } catch {}
  }
  return config;
});

// A 401 means the saved session is no longer valid; AuthContext listens for this.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new Event("restu:unauthorized"));
    }
    return Promise.reject(err);
  }
);

export default api;
