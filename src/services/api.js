import axios from "axios";

function resolveApiBaseUrl() {
  const configured = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
  try {
    const url = new URL(configured);
    const appHost = window.location.hostname;
    // When the app is opened on 127.0.0.1 but env points at localhost (or the reverse),
    // we normalize both sides to the active host so browser CORS/origin behavior stays predictable.
    if ([ "localhost", "127.0.0.1" ].includes(url.hostname) && [ "localhost", "127.0.0.1" ].includes(appHost)) {
      url.hostname = appHost;
    }
    return url.toString().replace(/\/$/, "");
  } catch {
    return configured;
  }
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
});

api.interceptors.request.use((config) => {
  // Auth is token-based, so every API request can derive credentials from local storage at send time.
  const token = localStorage.getItem("filingBuddyToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function parseJwtPayload(token) {
  try {
    const parts = String(token || "").split(".");
    if (parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

api.interceptors.response.use(
  (response) => {
    const refreshedToken = response.headers?.["x-auth-token"];
    if (refreshedToken) {
      const currentToken = localStorage.getItem("filingBuddyToken");
      const currentPayload = currentToken ? parseJwtPayload(currentToken) : null;
      const refreshedPayload = parseJwtPayload(refreshedToken);

      const currentIat = currentPayload?.iat || 0;
      const refreshedIat = refreshedPayload?.iat || 0;

      // Only commit the refreshed token if it is as new as or newer than the currently stored token.
      // This prevents an older in-flight response from overwriting a newer token when multiple
      // concurrent requests trigger sliding refreshes.
      if (!currentPayload || refreshedIat >= currentIat) {
        localStorage.setItem("filingBuddyToken", refreshedToken);
      }
    }
    return response;
  },
  (error) => {
    // We treat any 401 as a session reset so the UI does not drift into a half-authenticated state.
    if (error.response?.status === 401) {
      localStorage.removeItem("filingBuddyToken");
      localStorage.removeItem("filingBuddyUser");
      if (!window.location.pathname.includes("/login")) window.location.assign("/login");
    }
    return Promise.reject(error);
  },
);

export default api;
