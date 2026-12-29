const TOKEN_KEY = 'sentinel_token';

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
  }
}

function toQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '' && value !== 'all') {
      searchParams.set(key, String(value));
    }
  }
  const str = searchParams.toString();
  return str ? `?${str}` : '';
}

async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, {
    ...options,
    headers
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    if (!data && response.status >= 500) {
      throw new Error('Sentinel API is unavailable. Ensure the backend server is running.');
    }
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data;
}

export const api = {
  health() {
    return apiRequest('/api/health');
  },
  login(email, password) {
    return apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  },
  register(payload) {
    return apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  me() {
    return apiRequest('/api/auth/me');
  },
  listTickets(params) {
    return apiRequest(`/api/tickets${toQueryString(params)}`);
  },
  getTicket(id) {
    return apiRequest(`/api/tickets/${id}`);
  },
  createTicket(payload) {
    return apiRequest('/api/tickets', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  updateTicket(id, payload) {
    return apiRequest(`/api/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },
  transitionTicket(id, payload) {
    return apiRequest(`/api/tickets/${id}/transition`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
  },
  deleteTicket(id) {
    return apiRequest(`/api/tickets/${id}`, {
      method: 'DELETE'
    });
  },
  getAnalytics(days = 14) {
    return apiRequest(`/api/analytics?days=${days}`);
  },
  getRules() {
    return apiRequest('/api/rules');
  },
  updateRules(payload) {
    return apiRequest('/api/rules', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },
  async downloadReport(format = 'csv', params = {}) {
    const token = getToken();
    const query = toQueryString({ ...params, format });
    const response = await fetch(`/api/reports/export${query}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    if (!response.ok) {
      throw new Error('Failed to export report');
    }
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = format === 'json' ? 'sentinel-report.json' : 'sentinel-report.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }
};
