import { HttpErrorResponse } from '@angular/common/http';

export const API_BASE_URL = 'http://localhost:5000';

export const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export const API_ENDPOINTS = {
  auth: {
    register: `${API_BASE_URL}/auth/register`,
    login: `${API_BASE_URL}/auth/login`,
  },
  products: `${API_BASE_URL}/products`,
  productById: (id: number) => `${API_BASE_URL}/products/${id}`,
  orders: {
    base: `${API_BASE_URL}/orders`,
    cancel: (id: number) => `${API_BASE_URL}/orders/${id}/cancel`,
  },
} as const;

export function extractApiError(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Unable to reach the server. Please check that the backend is running.';
    }
    const body = error.error as
      | { message?: string; details?: string[] }
      | undefined;
    if (body?.details && Array.isArray(body.details) && body.details.length > 0) {
      return body.details.join(', ');
    }
    if (body?.message) {
      return body.message;
    }
  }
  return fallback;
}
