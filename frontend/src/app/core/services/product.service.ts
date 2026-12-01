import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ApiResponse,
  PaginatedResult,
  Product,
} from '../../shared/models/api.models';
import { API_ENDPOINTS } from './api.constants';

export interface ProductQueryParams {
  search?: string;
  page?: number;
  limit?: number;
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);

  getProducts(
    query: ProductQueryParams = {}
  ): Observable<ApiResponse<PaginatedResult<Product>>> {
    let params = new HttpParams();

    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.page !== undefined) {
      params = params.set('page', String(query.page));
    }
    if (query.limit !== undefined) {
      params = params.set('limit', String(query.limit));
    }

    return this.http.get<ApiResponse<PaginatedResult<Product>>>(
      API_ENDPOINTS.products,
      { params }
    );
  }
}
