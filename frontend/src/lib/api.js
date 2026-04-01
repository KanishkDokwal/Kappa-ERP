import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API_BASE = `${BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("kappa_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("kappa_token");
      localStorage.removeItem("kappa_user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (data) => api.post("/auth/login", data),
  register: (data) => api.post("/auth/register", data),
  me: () => api.get("/auth/me"),
};

export const productsAPI = {
  getAll: () => api.get("/products"),
  get: (id) => api.get(`/products/${id}`),
  create: (data) => api.post("/products", data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
};

export const ordersAPI = {
  create: (data) => api.post("/orders", data),
  getAll: () => api.get("/orders"),
  get: (id) => api.get(`/orders/${id}`),
  updateStatus: (id, status) => api.put(`/orders/${id}/status`, { status }),
  getGaryPO: (id) => api.get(`/orders/${id}/gary-po`, { responseType: "blob" }),
  getPickSheet: (id) => api.get(`/orders/${id}/pick-sheet`, { responseType: "blob" }),
  getGaryCSV: (id) => api.get(`/orders/${id}/gary-csv`, { responseType: "blob" }),
  getPackingLabels: (id) => api.get(`/orders/${id}/packing-labels`, { responseType: "blob" }),
};

export const playerSessionsAPI = {
  create: (data) => api.post("/player-sessions", data),
  getAll: () => api.get("/player-sessions"),
  get: (id) => api.get(`/player-sessions/${id}`),
  getByCode: (code) => api.get(`/player-sessions/by-code/${code}`),
  submitOrder: (code, data) => api.post(`/player-sessions/${code}/submit`, data),
  getSubmissions: (id) => api.get(`/player-sessions/${id}/submissions`),
  editSubmission: (sessionId, subId, data) => api.put(`/player-sessions/${sessionId}/submissions/${subId}`, data),
  approveSubmission: (sessionId, subId) => api.put(`/player-sessions/${sessionId}/submissions/${subId}/approve`),
  rejectSubmission: (sessionId, subId) => api.put(`/player-sessions/${sessionId}/submissions/${subId}/reject`),
  consolidate: (sessionId, poNumber) => api.post(`/player-sessions/${sessionId}/consolidate?po_number=${encodeURIComponent(poNumber)}`),
};

export const schemaAPI = {
  getKeys: () => api.get("/schema/keys"),
  createKey: (data) => api.post("/schema/keys", data),
  deleteKey: (id) => api.delete(`/schema/keys/${id}`),
};

export const staffAPI = {
  getSummary: (statusFilter) => api.get(`/staff/summary${statusFilter ? `?status_filter=${statusFilter}` : ""}`),
};

export const statsAPI = {
  get: () => api.get("/stats"),
};

export const seedAPI = {
  seed: () => api.post("/seed"),
};

export default api;
