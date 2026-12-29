const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
  } catch {
    throw new ApiError(
      'Could not reach the SplitEase API. Make sure the server is running on port 4000.',
      0,
    );
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      data?.error || `Request failed with status ${response.status}.`,
      response.status,
    );
  }
  return data;
}

export const api = {
  getGroups: () => request('/groups').then((data) => data.groups),
  getUsers: () => request('/users').then((data) => data.users),
  getGroup: (groupId) => request(`/groups/${groupId}`),
  createGroup: (payload) =>
    request('/groups', { method: 'POST', body: JSON.stringify(payload) }),
  createExpense: (groupId, payload) =>
    request(`/groups/${groupId}/expenses`, { method: 'POST', body: JSON.stringify(payload) }),
};
