const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

export const getStoredToken = () => localStorage.getItem("token");

const request = async (endpoint, options = {}) => {
  const token = getStoredToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      "Unable to connect to the server. Make sure the backend is running."
    );
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    const error = new Error(
      data?.message || `Request failed with status ${response.status}`
    );
    error.status = response.status;
    throw error;
  }

  return data;
};

export const authAPI = {
  register: (payload) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: (payload) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMe: () => request("/auth/me"),

  updateProfile: (payload) =>
    request("/auth/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  getSavedItems: () => request("/auth/saved"),

  toggleSavedItem: (itemId) =>
    request(`/auth/saved/${itemId}`, {
      method: "POST",
    }),
};

export const itemsAPI = {
  getStats: () => request("/items/stats"),

  getAll: (params = {}) => {
    const query = new URLSearchParams();
    if (params.search?.trim()) query.set("search", params.search.trim());
    if (params.status && params.status !== "All Items") {
      query.set("status", params.status);
    }
    if (params.category && params.category !== "All Categories") {
      query.set("category", params.category);
    }
    if (params.sort && params.sort !== "newest") {
      query.set("sort", params.sort);
    }
    if (params.limit) query.set("limit", String(params.limit));

    const qs = query.toString();
    return request(`/items${qs ? `?${qs}` : ""}`);
  },

  getById: (id) => request(`/items/${id}`),

  getMatches: (id) => request(`/items/${id}/matches`),

  getMyItems: () => request("/items/my-items"),

  create: (payload) =>
    request("/items", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (id, payload) =>
    request(`/items/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  remove: (id) =>
    request(`/items/${id}`, {
      method: "DELETE",
    }),

  getAdminDashboard: () => request("/items/admin/dashboard"),
};

export const commentsAPI = {
  getForItem: (itemId) => request(`/items/${itemId}/comments`),

  add: (itemId, text) =>
    request(`/items/${itemId}/comments`, {
      method: "POST",
      body: JSON.stringify({ text }),
    }),

  remove: (itemId, commentId) =>
    request(`/items/${itemId}/comments/${commentId}`, {
      method: "DELETE",
    }),
};

export const claimsAPI = {
  create: (payload) =>
    request("/claims", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMy: () => request("/claims/my"),

  getIncoming: () => request("/claims/incoming"),

  respond: (claimId, payload) =>
    request(`/claims/${claimId}/respond`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  withdraw: (claimId) =>
    request(`/claims/${claimId}`, {
      method: "DELETE",
    }),
};

export const notificationsAPI = {
  getAll: () => request("/notifications"),

  markRead: (id) =>
    request(`/notifications/${id}/read`, {
      method: "PUT",
    }),

  markAllRead: () =>
    request("/notifications/read-all", {
      method: "PUT",
    }),

  remove: (id) =>
    request(`/notifications/${id}`, {
      method: "DELETE",
    }),
};
