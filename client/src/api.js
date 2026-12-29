const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Could not reach the Paisa API. Make sure the server is running on port 4000.',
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
      data?.error || `Request failed (${response.status}). Please try again.`,
      response.status,
    );
  }

  return data;
}

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export const api = {
  getMeta: () => request('/meta'),

  getSummary: (month) => request(`/summary${buildQuery({ month })}`),

  listTransactions: (filters = {}) => request(`/transactions${buildQuery(filters)}`),

  createTransaction: (payload) =>
    request('/transactions', { method: 'POST', body: payload }),

  updateTransaction: (id, payload) =>
    request(`/transactions/${id}`, { method: 'PATCH', body: payload }),

  deleteTransaction: (id) => request(`/transactions/${id}`, { method: 'DELETE' }),

  getBudget: () => request('/budget'),

  updateBudget: (monthlyBudgetPaise) =>
    request('/budget', { method: 'PUT', body: { monthlyBudgetPaise } }),
};
