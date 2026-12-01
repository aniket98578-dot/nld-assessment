export const API_BASE_URL = 'http://localhost:5000';

export const API_ENDPOINTS = {
  auth: {
    register: `${API_BASE_URL}/auth/register`,
    login: `${API_BASE_URL}/auth/login`,
  },
  products: `${API_BASE_URL}/products`,
  orders: {
    base: `${API_BASE_URL}/orders`,
    cancel: (id: number) => `${API_BASE_URL}/orders/${id}/cancel`,
  },
} as const;
