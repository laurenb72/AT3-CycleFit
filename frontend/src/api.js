const API_BASE = "http://localhost:5000";

export function getToken() {
  // Auth token is persisted in localStorage so refreshes keep the session
  return localStorage.getItem("token");
}

export function setToken(token) {
  // Centralised setter so login/logout flows update storage consistently
  localStorage.setItem("token", token);
}

export async function apiFetch(path, options = {}) {
  // Pull token per-request so always use the latest stored value
  const token = getToken();

  // Default JSON headers; allow callers to extend/override via options.headers
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  // Bearer token auth matches the Flask @token_required middleware
  if (token) headers.Authorization = `Bearer ${token}`;

  // Compose the full URL and execute the request
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  // Attempt to parse JSON response; fall back to empty object if parsing fails
  const data = await res.json().catch(() => ({}));

  // Convert non-2xx responses into thrown errors so pages can handle via try/catch
  if (!res.ok) throw new Error(data.error || "Request failed");

  return data;
}