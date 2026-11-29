const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const TOKEN_KEY = "collegeos_auth_token";

function getHeaders() {
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json"
  };
  const token = typeof localStorage !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}/ai${path}`, {
    ...options,
    headers: {
      ...getHeaders(),
      ...(options.headers || {})
    },
    credentials: "include"
  });

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(json?.message || `Request failed (HTTP ${res.status})`);
    err.status = res.status;
    throw err;
  }
  return json;
}

export const aiApi = {
  getHealth: () => request("/health"),
  sendMessage: ({ message, history }) =>
    request("/chat", {
      method: "POST",
      body: JSON.stringify({ message, history })
    }),
  sendFeedback: ({ logId, feedback, comment = "" }) =>
    request("/feedback", {
      method: "POST",
      body: JSON.stringify({ logId, feedback, comment })
    }),
  submitEnquiry: (data) =>
    request("/enquiries", {
      method: "POST",
      body: JSON.stringify(data)
    }),

  // Admin / Authorized Staff
  getAdminStats: () => request("/admin/stats"),
  getAdminKnowledge: () => request("/admin/knowledge"),
  seedKnowledge: () => request("/admin/knowledge/seed", { method: "POST" }),
  createKnowledge: (data) =>
    request("/admin/knowledge", { method: "POST", body: JSON.stringify(data) }),
  updateKnowledge: (id, data) =>
    request(`/admin/knowledge/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteKnowledge: (id) =>
    request(`/admin/knowledge/${id}`, { method: "DELETE" }),
  getAdminLogs: (params = "") => request(`/admin/logs${params}`),
  getAdminEnquiries: (status = "") =>
    request(`/admin/enquiries${status ? `?status=${encodeURIComponent(status)}` : ""}`),
  updateAdminEnquiry: (id, data) =>
    request(`/admin/enquiries/${id}`, { method: "PATCH", body: JSON.stringify(data) })
};
