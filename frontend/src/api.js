import axios from "axios";

const api = axios.create({ baseURL: "/api" });

export function clearSession() {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("name");
}

// Attach the JWT to protected requests.
api.interceptors.request.use(config => {
  const token = sessionStorage.getItem("token");
  if (token && config.url !== "/auth/login" && config.url !== "/auth/register") {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// A failed login should show the form error. Only a rejected token ends a session.
api.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && error.config.headers.Authorization) {
    clearSession();
    window.location.replace("/login?expired");
  }
  return Promise.reject(error);
});

export default api;
