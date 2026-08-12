import axios from "axios";

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1",
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  if (config.headers.Authorization) {
    return config;
  }

  const token =
    typeof window !== "undefined"
      ? window.localStorage.getItem("safeguard.token") ??
        window.sessionStorage.getItem("safeguard.token")
      : null;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      window.localStorage.removeItem("safeguard.token");
      window.localStorage.removeItem("safeguard.user");
      window.sessionStorage.removeItem("safeguard.token");
      window.sessionStorage.removeItem("safeguard.user");
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);
