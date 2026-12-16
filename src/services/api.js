const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const AUTH_TOKEN_KEY = 'once_more_auth_token_v1';

let inMemoryToken =
  typeof window !== 'undefined' ? window.localStorage.getItem(AUTH_TOKEN_KEY) || '' : '';

export function getAuthToken() {
  return inMemoryToken;
}

export function setAuthToken(token = '') {
  inMemoryToken = token || '';
  if (typeof window !== 'undefined') {
    try {
      if (inMemoryToken) {
        window.localStorage.setItem(AUTH_TOKEN_KEY, inMemoryToken);
      } else {
        window.localStorage.removeItem(AUTH_TOKEN_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }
}

export function getEventsUrl() {
  const token = getAuthToken();
  const qs = token ? `?token=${encodeURIComponent(token)}` : '';
  return `${API_BASE}/api/events${qs}`;
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `API request failed (${res.status})`);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/api/health'),
  bootstrap: () => request('/api/bootstrap'),
  publicJoin: (qrToken, customerCode = '') =>
    request(
      `/api/public/join/${encodeURIComponent(qrToken)}${
        customerCode ? `?customerCode=${encodeURIComponent(customerCode)}` : ''
      }`
    ),

  // Auth
  adminLogin: (payload) =>
    request('/api/auth/admin/login', { method: 'POST', body: JSON.stringify(payload) }),
  shopkeeperLogin: (payload) =>
    request('/api/auth/shopkeeper/login', { method: 'POST', body: JSON.stringify(payload) }),
  sendShopkeeperOtp: (payload) =>
    request('/api/auth/shopkeeper/send-otp', { method: 'POST', body: JSON.stringify(payload) }),
  verifyShopkeeperOtp: (payload) =>
    request('/api/auth/shopkeeper/verify-otp', { method: 'POST', body: JSON.stringify(payload) }),

  // Shops
  addShop: (payload) =>
    request('/api/shops', { method: 'POST', body: JSON.stringify(payload) }),
  updateShop: (shopCode, payload) =>
    request(`/api/shops/${shopCode}`, { method: 'PUT', body: JSON.stringify(payload) }),
  changeShopStatus: (shopCode, status) =>
    request(`/api/shops/${shopCode}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteShop: (shopCode) => request(`/api/shops/${shopCode}`, { method: 'DELETE' }),
  updateShopPrefs: (shopCode, prefs) =>
    request(`/api/shops/${shopCode}/preferences`, {
      method: 'PATCH',
      body: JSON.stringify(prefs),
    }),

  // Loyalty Programs & Card Designer
  createProgram: (payload) =>
    request('/api/programs', { method: 'POST', body: JSON.stringify(payload) }),
  updateProgram: (programCode, payload) =>
    request(`/api/programs/${programCode}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  toggleProgramStatus: (programCode, status) =>
    request(`/api/programs/${programCode}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteProgram: (programCode) =>
    request(`/api/programs/${programCode}`, { method: 'DELETE' }),
  saveCardDesign: (programCode, design) =>
    request(`/api/programs/${programCode}/card-design`, {
      method: 'PUT',
      body: JSON.stringify(design),
    }),

  // Customers & Memberships
  addCustomer: (payload) =>
    request('/api/customers', { method: 'POST', body: JSON.stringify(payload) }),
  updateCustomer: (customerCode, payload) =>
    request(`/api/customers/${customerCode}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  changeCustomerStatus: (customerCode, status) =>
    request(`/api/customers/${customerCode}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteCustomer: (customerCode) =>
    request(`/api/customers/${customerCode}`, { method: 'DELETE' }),
  addShopCustomer: (shopCode, payload) =>
    request(`/api/shops/${shopCode}/customers`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteMembership: (membershipCode) =>
    request(`/api/memberships/${membershipCode}`, { method: 'DELETE' }),

  // Customer QR & Stamp / Reward Requests
  customerQrAuth: (payload) =>
    request('/api/customer-qr/auth', { method: 'POST', body: JSON.stringify(payload) }),
  ensureMembership: (payload) =>
    request('/api/memberships/ensure', { method: 'POST', body: JSON.stringify(payload) }),
  requestStamp: (payload) =>
    request('/api/stamp-requests', { method: 'POST', body: JSON.stringify(payload) }),
  approveStampRequest: (requestCode) =>
    request(`/api/stamp-requests/${requestCode}/approve`, { method: 'POST' }),
  rejectStampRequest: (requestCode) =>
    request(`/api/stamp-requests/${requestCode}/reject`, { method: 'POST' }),
  deleteStampRequest: (requestCode) =>
    request(`/api/stamp-requests/${requestCode}`, { method: 'DELETE' }),
  issueManualStamp: (payload) =>
    request('/api/stamps/manual', { method: 'POST', body: JSON.stringify(payload) }),
  requestReward: (payload) =>
    request('/api/reward-requests', { method: 'POST', body: JSON.stringify(payload) }),
  approveRewardRequest: (requestCode) =>
    request(`/api/reward-requests/${requestCode}/approve`, { method: 'POST' }),
  rejectRewardRequest: (requestCode) =>
    request(`/api/reward-requests/${requestCode}/reject`, { method: 'POST' }),
  deleteRewardRequest: (requestCode) =>
    request(`/api/reward-requests/${requestCode}`, { method: 'DELETE' }),

  // Admin Settings
  updateAdminProfile: (payload) =>
    request('/api/admin/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  changeAdminPassword: (payload) =>
    request('/api/admin/password', { method: 'PUT', body: JSON.stringify(payload) }),
  updatePlatformSettings: (payload) =>
    request('/api/platform-settings', { method: 'PUT', body: JSON.stringify(payload) }),
};
