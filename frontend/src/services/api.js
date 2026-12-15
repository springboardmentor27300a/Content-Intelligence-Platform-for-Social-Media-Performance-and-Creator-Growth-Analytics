// API Service for Creator Dashboard (SQLite Auth + Multi-Module Analytics)
const host = typeof window !== 'undefined' && window.location.hostname ? window.location.hostname : '127.0.0.1';
export const API_ROOT = (import.meta.env.VITE_API_URL || `http://${host}:8000`).replace(/\/+$/, '');
const API_BASE = `${API_ROOT}/api`;

const TOKEN_KEY = 'creator_dashboard_token';
const USER_KEY = 'creator_dashboard_user';

// Clear any legacy persistent localStorage session so every new browser tab requires login
if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getAuthToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredUser() {
  try {
    const raw = sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(token, user) {
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  if (user) sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function fetchJson(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `HTTP error! status: ${res.status}`);
  }
  return data;
}

export const api = {
  // Project 1 SQLite Auth & Strict RBAC
  login: (email, password) =>
    fetchJson('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (name, email, password, role = 'Creator') =>
    fetchJson('/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    }),
  getMe: () => fetchJson('/auth/me'),
  updateProfile: (payload) =>
    fetchJson('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  adminUpdateUserRole: (email, role) =>
    fetchJson(`/auth/users/${encodeURIComponent(email)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  adminUpdateUserAccess: (email, payload) =>
    fetchJson(`/auth/users/${encodeURIComponent(email)}/access`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  adminCloseUserPlan: (email) =>
    fetchJson(`/auth/users/${encodeURIComponent(email)}/close-plan`, {
      method: 'POST',
    }),
  adminGetOverview: () => fetchJson('/auth/admin/overview'),
  adminApproveRequest: (requestId) =>
    fetchJson(`/auth/admin/requests/${requestId}/approve`, {
      method: 'POST',
    }),
  adminRejectRequest: (requestId) =>
    fetchJson(`/auth/admin/requests/${requestId}/reject`, {
      method: 'POST',
    }),
  getTeam: () => fetchJson('/auth/team'),

  // Billing & Individual API Access (INR + Admin Approval)
  getBillingCatalog: () => fetchJson('/billing/catalog'),
  getMyPaymentRequests: () => fetchJson('/billing/my-requests'),
  unlockPlatform: (platform, paymentReference) =>
    fetchJson('/billing/unlock-platform', {
      method: 'POST',
      body: JSON.stringify({ platform, payment_reference: paymentReference }),
    }),
  selectPlan: (payload) =>
    fetchJson('/billing/select-plan', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Analytics
  getKpis: () => fetchJson('/analytics/kpis'),
  getTimeline: (days = 30) => fetchJson(`/analytics/timeline?days=${days}`),
  getPlatformDistribution: () => fetchJson('/analytics/platforms-distribution'),
  getRealtimePulse: () => fetchJson('/analytics/realtime'),

  // Content
  getContents: (platform, status, sortBy, search) => {
    const params = new URLSearchParams();
    if (platform) params.append('platform', platform);
    if (status) params.append('status', status);
    if (sortBy) params.append('sort_by', sortBy);
    if (search) params.append('search', search);
    return fetchJson(`/content?${params.toString()}`);
  },
  getTopPerforming: () => fetchJson('/content/top-performing'),
  compareContent: (id1, id2) => fetchJson(`/content/compare?id1=${id1}&id2=${id2}`),
  createContent: (data) =>
    fetchJson('/content', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Audience
  getAudienceOverview: () => fetchJson('/audience/overview'),
  getDemographics: () => fetchJson('/audience/demographics'),
  getActiveHours: () => fetchJson('/audience/active-hours'),
  getGrowthVelocity: () => fetchJson('/audience/growth-velocity'),

  // Trends & Growth
  getTrendingHashtags: () => fetchJson('/trends/hashtags'),
  getViralRadar: () => fetchJson('/trends/radar'),
  getReachForecast: (days = 60) => fetchJson(`/trends/forecast?days=${days}`),

  // Revenue & Deals
  getRevenueSummary: () => fetchJson('/revenue/summary'),
  getDeals: (status) => fetchJson(status ? `/revenue/deals?status=${status}` : '/revenue/deals'),
  createDeal: (dealData) =>
    fetchJson('/revenue/deal', {
      method: 'POST',
      body: JSON.stringify(dealData),
    }),
  updateDealStatus: (id, status) =>
    fetchJson(`/revenue/deal/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteDeal: (id) =>
    fetchJson(`/revenue/deal/${id}`, {
      method: 'DELETE',
    }),
  getMonthlyRevenueHistory: () => fetchJson('/revenue/monthly-history'),

  // Social
  getPlatforms: () => fetchJson('/social/platforms'),
  getSocialVideos: () => fetchJson('/social/videos'),
  getTrackedHandles: () => fetchJson('/social/tracked-handles'),
  addTrackedHandle: (payload) =>
    fetchJson('/social/tracked-handles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  refreshTrackedHandle: (id) =>
    fetchJson(`/social/tracked-handles/${id}/refresh`, { method: 'POST' }),
  deleteTrackedHandle: (id) =>
    fetchJson(`/social/tracked-handles/${id}`, { method: 'DELETE' }),
  getAgencyDeliverables: () => fetchJson('/social/agency/deliverables'),
  createAgencyDeliverable: (payload) =>
    fetchJson('/social/agency/deliverables', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAgencyDeliverable: (id, status) =>
    fetchJson(`/social/agency/deliverables/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteAgencyDeliverable: (id) =>
    fetchJson(`/social/agency/deliverables/${id}`, { method: 'DELETE' }),
  getMarketingCampaigns: () => fetchJson('/social/marketing/campaigns'),
  createMarketingCampaign: (payload) =>
    fetchJson('/social/marketing/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateMarketingCampaign: (id, status) =>
    fetchJson(`/social/marketing/campaigns/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteMarketingCampaign: (id) =>
    fetchJson(`/social/marketing/campaigns/${id}`, { method: 'DELETE' }),
  saveSocialHandle: (platformName, handle, accessToken = '') =>
    fetchJson(`/social/handle/${encodeURIComponent(platformName)}`, {
      method: 'POST',
      body: JSON.stringify({ handle, access_token: accessToken }),
    }),
  connectPlatform: (platformName, payload) =>
    fetchJson(`/social/connect/${encodeURIComponent(platformName)}`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    }),
  disconnectPlatform: (platformName) =>
    fetchJson(`/social/disconnect/${encodeURIComponent(platformName)}`, {
      method: 'POST',
    }),
  syncPlatform: (platformName) =>
    fetchJson(`/social/sync/${encodeURIComponent(platformName)}`, {
      method: 'POST',
    }),
  syncAllPlatforms: () =>
    fetchJson('/social/sync-all', {
      method: 'POST',
    }),

  // Notifications
  getNotifications: () => fetchJson('/notifications'),
  markNotificationRead: (id) =>
    fetchJson(`/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () =>
    fetchJson('/notifications/mark-all-read', { method: 'POST' }),

  // Reports
  getReportSummary: () => fetchJson('/reports/summary'),
  getCsvExportUrl: (dataset) =>
    `${API_BASE}/reports/export/csv?dataset=${dataset}&token=${encodeURIComponent(getAuthToken() || '')}`,

  // Milestones
  getMilestones: () => fetchJson('/milestones'),
};
