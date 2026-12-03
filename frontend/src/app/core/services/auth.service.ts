import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import {
  ApiResponse,
  AuthResponse,
  AuthUser,
  LoginRequest,
  RegisterRequest,
  UserAccess,
  UserRole,
} from '../../shared/models/api.models';
import { API_ENDPOINTS } from './api.constants';

const TOKEN_STORAGE_KEY = 'nld_auth_token';
const USER_STORAGE_KEY = 'nld_auth_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly tokenSignal = signal<string | null>(
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  private readonly userSignal = signal<AuthUser | null>(this.readStoredUser());

  readonly token = this.tokenSignal.asReadonly();
  readonly currentUser = this.userSignal.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this.tokenSignal()));
  readonly userRole = computed<UserRole | null>(
    () => this.userSignal()?.role ?? null
  );
  readonly userAccess = computed<UserAccess | null>(
    () => this.userSignal()?.access ?? null
  );
  readonly canPlaceOrder = computed(
    () => this.userRole() === 'USER' && this.userAccess() === 'CREATE'
  );
  readonly canManageProducts = computed(() => this.userRole() === 'ADMIN');

  register(payload: RegisterRequest): Observable<ApiResponse<AuthUser>> {
    return this.http.post<ApiResponse<AuthUser>>(
      API_ENDPOINTS.auth.register,
      payload
    );
  }

  login(payload: LoginRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http.post<ApiResponse<AuthResponse>>(
      API_ENDPOINTS.auth.login,
      payload
    );
  }

  setSession(token: string, user: AuthUser): void {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    this.tokenSignal.set(token);
    this.userSignal.set(user);
  }

  logout(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    void this.router.navigate(['/login']);
  }

  hasRole(allowedRoles: UserRole[]): boolean {
    const role = this.userRole();
    return role !== null && allowedRoles.includes(role);
  }

  hasAccess(allowedAccess: UserAccess[]): boolean {
    const role = this.userRole();
    if (role === 'ADMIN') {
      return true;
    }
    const access = this.userAccess();
    return role === 'USER' && access !== null && allowedAccess.includes(access);
  }

  private readStoredUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      localStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
  }
}
