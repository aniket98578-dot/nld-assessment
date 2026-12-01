import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ApiResponse,
  CreateOrderRequest,
  OrderStatus,
  OrderSummary,
  PaginatedResult,
} from '../../shared/models/api.models';
import { API_ENDPOINTS } from './api.constants';

export interface OrderQueryParams {
  status?: OrderStatus | '';
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  createOrder(
    payload: CreateOrderRequest
  ): Observable<ApiResponse<OrderSummary>> {
    return this.http.post<ApiResponse<OrderSummary>>(
      API_ENDPOINTS.orders.base,
      payload
    );
  }

  getOrders(
    query: OrderQueryParams = {}
  ): Observable<ApiResponse<PaginatedResult<OrderSummary>>> {
    let params = new HttpParams();

    if (query.status) {
      params = params.set('status', query.status);
    }
    if (query.from) {
      params = params.set('from', query.from);
    }
    if (query.to) {
      params = params.set('to', query.to);
    }
    if (query.page !== undefined) {
      params = params.set('page', String(query.page));
    }
    if (query.limit !== undefined) {
      params = params.set('limit', String(query.limit));
    }

    return this.http.get<ApiResponse<PaginatedResult<OrderSummary>>>(
      API_ENDPOINTS.orders.base,
      { params }
    );
  }

  cancelOrder(orderId: number): Observable<ApiResponse<OrderSummary>> {
    return this.http.post<ApiResponse<OrderSummary>>(
      API_ENDPOINTS.orders.cancel(orderId),
      {}
    );
  }
}
