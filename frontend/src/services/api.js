const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error || "Something went wrong");
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  checkAuth: () => request("/api/auth/check"),
  login: (body) => request("/api/login", { method: "POST", body: JSON.stringify(body) }),
  register: (body) => request("/api/register", { method: "POST", body: JSON.stringify(body) }),
  logout: () => request("/api/logout", { method: "POST" }),

  getProfile: () => request("/api/profile"),
  editProfile: (body) => request("/api/edit_profile", { method: "POST", body: JSON.stringify(body) }),

  getStore: () => request("/api/store"),
  getItemDetail: (item) => request(`/api/item_detail/${encodeURIComponent(item)}`),

  getCart: () => request("/api/cart"),
  addToCart: (body) => request("/api/cart/add", { method: "POST", body: JSON.stringify(body) }),
  updateCart: (body) => request("/api/cart/update", { method: "POST", body: JSON.stringify(body) }),

  getShippingInfo: () => request("/api/shipping_info"),
  saveShippingInfo: (body) => request("/api/shipping_info", { method: "POST", body: JSON.stringify(body) }),

  getCheckout: () => request("/api/checkout"),
  placeOrder: (body) => request("/api/checkout", { method: "POST", body: JSON.stringify(body) }),
  getOrderHistory: () => request("/api/order_history"),
  getSuccess: (confirmationNumber) => request(`/api/success/${encodeURIComponent(confirmationNumber)}`),
};
