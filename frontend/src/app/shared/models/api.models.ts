export type UserRole = 'ADMIN' | 'USER';
export type UserAccess = 'VIEW' | 'CREATE';
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED';

export interface AuthUser {
  id: number;
  email: string;
  role: UserRole;
  access: UserAccess | null;
}

export interface RegisterRequest {
  email: string;
  password: string;
  role: UserRole;
  access?: UserAccess;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  stock_qty: number;
  price: number;
  created_at: string;
}

export interface CreateProductRequest {
  name: string;
  sku: string;
  stock_qty: number;
  price: number;
}

export interface UpdateProductRequest {
  name?: string;
  stock_qty?: number;
  price?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItemRequest {
  sku: string;
  qty: number;
}

export interface CreateOrderRequest {
  items: OrderItemRequest[];
}

export interface OrderSummary {
  id: number;
  order_number: string;
  status: OrderStatus;
  total_amount: number;
  item_count: number;
  customer_email?: string | null;
  created_at: string;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}
