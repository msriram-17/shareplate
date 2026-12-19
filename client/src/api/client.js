const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'shareplate_auth_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  constructor(message, status, code, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, { method = 'GET', body, params } = {}) {
  const url = new URL(`${API_BASE}${path}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        url.searchParams.set(key, String(val));
      }
    });
  }

  const headers = { Accept: 'application/json' };
  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the SharePlate server. Please check that the API is running.',
      0,
      'NETWORK_ERROR'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const errInfo = payload?.error || {};
    throw new ApiError(
      errInfo.message || `Request failed with status ${response.status}`,
      response.status,
      errInfo.code || 'REQUEST_FAILED',
      errInfo.details || null
    );
  }

  return payload?.data ?? payload;
}

export const api = {
  auth: {
    register: (data) => apiRequest('/auth/register', { method: 'POST', body: data }),
    login: (data) => apiRequest('/auth/login', { method: 'POST', body: data }),
    me: () => apiRequest('/auth/me'),
    updateProfile: (data) => apiRequest('/auth/me', { method: 'PATCH', body: data }),
  },
  listings: {
    list: (params) => apiRequest('/listings', { params }),
    getById: (id) => apiRequest(`/listings/${id}`),
    create: (data) => apiRequest('/listings', { method: 'POST', body: data }),
    update: (id, data) => apiRequest(`/listings/${id}`, { method: 'PATCH', body: data }),
    remove: (id) => apiRequest(`/listings/${id}`, { method: 'DELETE' }),
  },
  claims: {
    create: (data) => apiRequest('/claims', { method: 'POST', body: data }),
    my: () => apiRequest('/claims/my'),
    incoming: () => apiRequest('/claims/incoming'),
    updateStatus: (id, data) => apiRequest(`/claims/${id}/status`, { method: 'PATCH', body: data }),
  },
  stats: {
    summary: () => apiRequest('/stats/summary'),
    my: () => apiRequest('/stats/my'),
  },
};
